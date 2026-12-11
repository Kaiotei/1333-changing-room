/* iOS pinch-zoom: Safari fires these instead of standard touch events, and they
   bypass touch-action entirely. Must be passive:false or preventDefault is a no-op. */
["gesturestart", "gesturechange", "gestureend"].forEach(function (ev) { document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false }); });
