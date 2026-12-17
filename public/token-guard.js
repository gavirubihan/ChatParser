(function () {
  var TOKEN_PARAM = 'customer_session_token';
  var TOKEN_RE = /^polar_cst_[A-Za-z0-9_-]{16,128}$/;
  var pendingToken = null;

  try {
    var url = new URL(window.location.href);
    if (url.searchParams.has(TOKEN_PARAM)) {
      var raw = url.searchParams.get(TOKEN_PARAM);
      if (raw && TOKEN_RE.test(raw)) {
        pendingToken = raw;
      }
      // Strip customer_session_token unconditionally before analytics/history capture it.
      url.searchParams.delete(TOKEN_PARAM);
      var clean = url.pathname + (url.search ? url.search : '') + (url.hash ? url.hash : '');
      window.history.replaceState(window.history.state, '', clean);
    }
  } catch (_) {
    /* ignore malformed URL or restricted history API */
  }

  try {
    Object.defineProperty(window, '__cpConsumeCheckoutToken', {
      value: function () {
        var token = pendingToken;
        pendingToken = null;
        return token;
      },
      writable: false,
      configurable: false,
      enumerable: false,
    });
  } catch (_) {
    /* ignore if already defined */
  }
})();
