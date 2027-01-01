(function () {
  'use strict';
  window.GameBridge = {
    mode: 'clean',
    init: function () {},
    isAdsReady: function () { return false; },
    interstitial: function (type, name, onDone) {
      if (onDone) onDone();
    },
    rewarded: function (name, onReward) {
      // Basic Launch runs without ad breaks; grant the bonus directly.
      if (onReward) onReward();
    },
    cloudSave: function () {},
    cloudLoad: function (cb) { if (cb) cb(null); }
  };
})();
