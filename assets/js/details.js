/* Question details: loads one published question from the API. */
(function () {
  var UI = OGAUI,
    h = UI.h;
  var box = document.getElementById("detail");

  function message(title, text, withRetry) {
    UI.clear(box);
    var kids = [h("h1", { text: title }), h("p", { text: text })];
    if (withRetry) {
      var retry = h("button", {
        class: "btn alt",
        type: "button",
        text: "Try again",
      });
      retry.addEventListener("click", load);
      kids.push(retry);
    } else {
      kids.push(
        h("a", { class: "btn", href: "browse.html", text: "Browse questions" }),
      );
    }
    var attrs = { class: "empty" };
    if (withRetry) attrs.role = "alert";
    box.appendChild(h("div", attrs, kids));
  }

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);

    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
      script.async = true;
      script.onload = function () {
        if (window.pdfjsLib) resolve(window.pdfjsLib);
        else reject(new Error("The PDF preview library could not be started."));
      };
      script.onerror = function () {
        reject(new Error("The PDF preview library could not be loaded."));
      };
      document.head.appendChild(script);
    });
  }

  function renderPdfPreview(host, url, courseCode) {
    UI.clear(host);

    var toolbar = h("div", { class: "pdf-preview-toolbar" });
    var previous = h("button", {
      class: "btn alt sm",
      type: "button",
      text: "Previous",
      disabled: "",
    });
    var pageLabel = h("span", {
      class: "pdf-page-label",
      role: "status",
      text: "Loading PDF…",
    });
    var next = h("button", {
      class: "btn alt sm",
      type: "button",
      text: "Next",
      disabled: "",
    });
    toolbar.appendChild(previous);
    toolbar.appendChild(pageLabel);
    toolbar.appendChild(next);

    var pageWrap = h("div", { class: "pdf-page-wrap" });
    var canvas = document.createElement("canvas");
    canvas.className = "pdf-page-canvas";
    canvas.setAttribute("aria-label", "PDF page preview");
    pageWrap.appendChild(canvas);

    var status = h("p", {
      class: "pdf-preview-status muted",
      role: "status",
      text: "Preparing the question paper preview…",
    });

    host.appendChild(toolbar);
    host.appendChild(status);
    host.appendChild(pageWrap);

    var pdf = null;
    var currentPage = 1;
    var renderVersion = 0;

    function updateControls() {
      pageLabel.textContent = pdf
        ? "Page " + currentPage + " of " + pdf.numPages
        : "Loading PDF…";
      previous.disabled = !pdf || currentPage <= 1;
      next.disabled = !pdf || currentPage >= pdf.numPages;
    }

    function renderPage() {
      if (!pdf) return;
      var version = ++renderVersion;
      updateControls();
      status.textContent = "Rendering page " + currentPage + "…";
      status.hidden = false;

      pdf.getPage(currentPage).then(function (page) {
        if (version !== renderVersion) return;

        var baseViewport = page.getViewport({ scale: 1 });
        var availableWidth = Math.max(240, pageWrap.clientWidth - 24);
        var scale = Math.min(2, availableWidth / baseViewport.width);
        var viewport = page.getViewport({ scale: scale });
        var pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        var context = canvas.getContext("2d");

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = Math.floor(viewport.width) + "px";
        canvas.style.height = Math.floor(viewport.height) + "px";

        var transform =
          pixelRatio === 1 ? null : [pixelRatio, 0, 0, pixelRatio, 0, 0];

        return page.render({
          canvasContext: context,
          viewport: viewport,
          transform: transform,
        }).promise;
      }).then(function () {
        if (version !== renderVersion) return;
        status.hidden = true;
        updateControls();
      }).catch(function () {
        if (version !== renderVersion) return;
        status.textContent =
          "This page could not be displayed. You can still open the PDF in a new tab.";
        status.hidden = false;
      });
    }

    previous.addEventListener("click", function () {
      if (pdf && currentPage > 1) {
        currentPage--;
        renderPage();
      }
    });
    next.addEventListener("click", function () {
      if (pdf && currentPage < pdf.numPages) {
        currentPage++;
        renderPage();
      }
    });

    loadPdfJs().then(function (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

      return pdfjs.getDocument({
        url: url,
        disableRange: true,
        disableStream: true,
        isEvalSupported: false,
      }).promise;
    }).then(function (documentPdf) {
      pdf = documentPdf;
      currentPage = 1;
      updateControls();
      renderPage();
    }).catch(function () {
      UI.clear(host);
      host.appendChild(
        h("p", {
          class: "pdf-preview-status",
          role: "alert",
          text: "The PDF preview could not be loaded. Please use the download button or open the file in a new tab.",
        }),
      );
      host.appendChild(
        h("a", {
          class: "btn alt",
          href: url,
          target: "_blank",
          rel: "noopener",
          text: "Open PDF in a new tab",
        }),
      );
    });
  }

  function show(x) {
    document.title =
      x.courseCode + " " + x.courseTitle + " | " + OGA.getSettings().siteName;
    var rows = [
      ["Department", x.department],
      ["Programme", x.programme],
      ["Level", x.level],
      ["Semester", x.semester],
      ["Academic session", x.session || "Not set"],
      ["Examination year", String(x.examYear)],
      [
        "Document",
        x.hasDocument ? "PDF available" : "No document attached yet",
      ],
    ];
    if (x.notes) rows.push(["Notes", x.notes]);
    var dl = h("dl", { class: "meta" });
    rows.forEach(function (r) {
      dl.appendChild(h("dt", { text: r[0] }));
      dl.appendChild(h("dd", { text: r[1] }));
    });

    var downloadHref = OGA.fileUrl(x.id, true);
    var previewHref = OGA.fileUrl(x.id, false);
    var action = x.hasDocument
      ? h("a", { class: "btn", href: downloadHref, text: "Download" })
      : h("button", {
          class: "btn",
          type: "button",
          disabled: "",
          text: "Download unavailable",
        });

    var preview = h("div", { class: "pdf-preview" });
    if (x.hasDocument) {
      renderPdfPreview(preview, previewHref, x.courseCode);
    } else {
      preview.appendChild(
        h("div", {}, [
          h("strong", { text: "No document to preview" }),
          h("p", {
            class: "muted",
            text: "The document for this question has not been uploaded yet.",
          }),
        ]),
      );
    }

    UI.clear(box);
    box.appendChild(
      h("div", {}, [
        h("h1", { text: x.courseCode + " – " + x.courseTitle }),
        h("div", { class: "detail" }, [
          h("div", {}, [dl, h("p", {}, [action])]),
          h("div", {}, [
            h("h2", { text: "Preview" }),
            preview,
            x.hasDocument
              ? h("p", { class: "muted" }, [
                  h("a", {
                    href: previewHref,
                    target: "_blank",
                    rel: "noopener",
                    text: "Open the original PDF in a new tab.",
                  }),
                ])
              : null,
          ]),
        ]),
      ]),
    );
  }

  function load() {
    var back = document.getElementById("back"),
      saved = "";
    try {
      saved = sessionStorage.getItem("oga_last_browse") || "";
    } catch (e) {}
    back.href = "browse.html" + (saved ? "?" + saved : "");

    var id = new URLSearchParams(location.search).get("id") || "";
    if (!/^\d{1,10}$/.test(id)) {
      document.title = "Question not found";
      return message(
        "Question not found",
        "This question may have been removed or is not published.",
      );
    }
    UI.clear(box);
    box.appendChild(
      h("p", { class: "muted", role: "status", text: "Loading…" }),
    );
    OGA.question(id).then(show, function (err) {
      if (err && err.status === 404) {
        document.title = "Question not found";
        return message(
          "Question not found",
          "This question may have been removed or is not published.",
        );
      }
      message(
        "Question could not be loaded",
        (err && err.message) || "Please try again.",
        true,
      );
    });
  }

  window.OGAPage = { render: function () {} };
  load();
})();
