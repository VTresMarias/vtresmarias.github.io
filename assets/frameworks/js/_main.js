const emojiSegmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const emojiPattern = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}\u20E3]/u;

function styleEmojis(root) {
  if (!emojiSegmenter) { return; }
  
  const textNodes = [];
  if (root.nodeType === Node.TEXT_NODE) {
    textNodes.push(root);
  } else {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) { textNodes.push(walker.currentNode); }
  }
  
  textNodes.forEach(textNode => {
    const parent = textNode.parentElement;
    if (!parent || parent.closest("script, style, noscript, textarea, title, option, svg, math, .emoji") || parent.isContentEditable) { return; }
    
    const segments = Array.from(emojiSegmenter.segment(textNode.data));
    if (!segments.some(({ segment }) => emojiPattern.test(segment))) { return; }
    
    const fragment = document.createDocumentFragment();
    segments.forEach(({ segment }) => {
      if (emojiPattern.test(segment)) {
        const emoji = document.createElement("span");
        emoji.className = "emoji";
        emoji.textContent = segment;
        fragment.appendChild(emoji);
      } else {
        fragment.appendChild(document.createTextNode(segment));
      }
    });
    textNode.replaceWith(fragment);
  });
}

// root launch args
function init() {
  styleEmojis(document.body);
  new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === "characterData") {
        styleEmojis(record.target);
      } else {
        record.addedNodes.forEach(styleEmojis);
      }
    });
  }).observe(document.body, { childList: true, characterData: true, subtree: true });

  const qrRequired = document.body.dataset.requiresqr == "true";
  let initialized = false;

  const finishInit = () => {
    if (initialized) { return; }
    initialized = true;
    pageInit(); // pageInit() args
    removeSplash();
    cookieDetect();
  };

  // init nextgen loader (the segoeLoaders Project)
  const spinner = document.querySelector(".segLdrTrial");
  if (spinner) {
    const segoeLoader = document.createElement("script");
    segoeLoader.src = "https://cdn.jsdelivr.net/gh/thebelovedmoon/segoeLoaders@rebuild/assets/js/segoeLoaders.js";
    segoeLoader.onload = () => {
      if (typeof window.segoeLdrs !== "function") {
        console.error("segoeLoaders loaded without exposing segoeLdrs.");
        return;
      }

      if (!document.fonts || typeof document.fonts.load !== "function") {
        console.error("Font loading is unavailable; skipping the segoeLoaders spinner.");
        return;
      }

      const fontProbe = spinner.dataset.spinnerversion === "1" ? "\uE052" : "\uE100";
      document.fonts.load('5rem "Segoe Boot Semilight"', fontProbe).then(
        fontFaces => {
          if (fontFaces.length === 0) {
            console.error("The segoeLoaders font did not load; skipping the spinner.");
            return;
          }

          window.segoeLdrs(".segLdrTrial");
          spinner.classList.add("isReady");
        },
        error => {
          console.error("Failed to load the segoeLoaders font.", error);
        },
      );
    };
    segoeLoader.onerror = () => {
      console.error("Failed to load segoeLoaders.");
    };
    document.head.appendChild(segoeLoader);
  }

  // QRCODE GENERATOR, load only if there's data-requiresqr in body
  if (qrRequired) {
    const qrRequires = document.createElement("script");
    qrRequires.src = "https://cdn.jsdelivr.net/npm/qrcode_js/qrcode.min.js";
    qrRequires.type = "text/javascript";
    qrRequires.onload = finishInit;
    document.head.appendChild(qrRequires);
    return;
  }

  finishInit();
}

function removeSplash() {
  setTimeout(() => {
    document.querySelector("#loaderFade").style.opacity = "0";
    setTimeout(() => {
      document.querySelector("#loaderFade").style.display = "none";
      document.querySelector("#loadBlock").style.height = "0";
      setTimeout(() => { document.querySelector("#loadBlock").remove(); }, 1250);
    }, 1250);
  }, 1250);
}

function panelOpen() { document.querySelector("#mobileNav").setAttribute("style", "transform: initial;"); }
function panelClose() { document.querySelector("#mobileNav").setAttribute("style", "transform: translateY(-15rem);"); }

function navBtnHide(lbl) {
  let format = ["desktop", "mobile"];
  for (let v = 0; v < format.length; v++) { document.querySelector(`#btn-${lbl}-${format[v]}`).setAttribute("style", "display: none;"); }
}