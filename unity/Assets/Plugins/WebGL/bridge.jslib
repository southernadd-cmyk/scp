// Calls from Unity out to the page. The page sets window.UnrememberedUnity before loading Unity.
mergeInto(LibraryManager.library, {
  UnrememberedReady: function () {
    if (window.UnrememberedUnity) window.UnrememberedUnity.ready();
  },
  UnrememberedError: function (message) {
    if (window.UnrememberedUnity) window.UnrememberedUnity.error(UTF8ToString(message));
  },
});
