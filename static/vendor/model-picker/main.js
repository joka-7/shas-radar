import { c as ba, P as Xe, d as Ia, l as nd, m as rd, b as ld, s as od } from "./chunk-currentConfig.js";
const On = {
  chatgpt: {
    id: "chatgpt",
    name: "ChatGPT",
    homeUrl: "https://chatgpt.com/",
    buildUrl: (a) => `https://chatgpt.com/?${new URLSearchParams({ q: a, hints: "search" })}`
  },
  claude: {
    id: "claude",
    name: "Claude",
    homeUrl: "https://claude.ai/new",
    buildUrl: (a) => `https://claude.ai/new?${new URLSearchParams({ q: a })}`
  },
  gemini: {
    id: "gemini",
    name: "Gemini (Google AI Mode)",
    homeUrl: "https://www.google.com/",
    // gemini.google.com itself has no known prefill parameter. Google
    // Search's AI Mode does (`udm=50`), and is the more reliable target for
    // "ask Google's AI this" — that's what this actually opens.
    buildUrl: (a) => `https://www.google.com/search?${new URLSearchParams({ q: a, udm: "50" })}`
  },
  geminiApp: {
    id: "geminiApp",
    name: "Gemini",
    homeUrl: "https://gemini.google.com/app",
    // The real Gemini app, distinct from the AI-Mode entry above. It has no
    // known query-prefill parameter — opens the plain app; the question
    // still goes to the clipboard.
    buildUrl: null
  },
  groq: {
    id: "groq",
    name: "Groq",
    homeUrl: "https://groq.com/",
    // No known query-prefill parameter for Groq's consumer chat product —
    // opens the plain homepage; the question still goes to the clipboard.
    buildUrl: null
  }
}, ec = "aiExternalChatFavorite";
function id(a) {
  return Object.hasOwn(On, a);
}
function ud(a, y = ec) {
  const f = ba().getItem(y);
  return f !== null && id(f) ? f : null;
}
function sd(a, y, f = ec) {
  const N = ba();
  a === null ? N.removeItem(f) : N.setItem(f, a);
}
var Ti = { exports: {} }, kr = {}, Ri = { exports: {} }, W = {};
/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var ja;
function ad() {
  if (ja) return W;
  ja = 1;
  var a = Symbol.for("react.element"), y = Symbol.for("react.portal"), f = Symbol.for("react.fragment"), N = Symbol.for("react.strict_mode"), j = Symbol.for("react.profiler"), T = Symbol.for("react.provider"), C = Symbol.for("react.context"), F = Symbol.for("react.forward_ref"), D = Symbol.for("react.suspense"), B = Symbol.for("react.memo"), O = Symbol.for("react.lazy"), K = Symbol.iterator;
  function H(d) {
    return d === null || typeof d != "object" ? null : (d = K && d[K] || d["@@iterator"], typeof d == "function" ? d : null);
  }
  var Se = { isMounted: function() {
    return !1;
  }, enqueueForceUpdate: function() {
  }, enqueueReplaceState: function() {
  }, enqueueSetState: function() {
  } }, Ee = Object.assign, te = {};
  function J(d, g, V) {
    this.props = d, this.context = g, this.refs = te, this.updater = V || Se;
  }
  J.prototype.isReactComponent = {}, J.prototype.setState = function(d, g) {
    if (typeof d != "object" && typeof d != "function" && d != null) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
    this.updater.enqueueSetState(this, d, g, "setState");
  }, J.prototype.forceUpdate = function(d) {
    this.updater.enqueueForceUpdate(this, d, "forceUpdate");
  };
  function Y() {
  }
  Y.prototype = J.prototype;
  function _e(d, g, V) {
    this.props = d, this.context = g, this.refs = te, this.updater = V || Se;
  }
  var Ke = _e.prototype = new Y();
  Ke.constructor = _e, Ee(Ke, J.prototype), Ke.isPureReactComponent = !0;
  var Ne = Array.isArray, rt = Object.prototype.hasOwnProperty, Re = { current: null }, Oe = { key: !0, ref: !0, __self: !0, __source: !0 };
  function qe(d, g, V) {
    var Q, X = {}, q = null, ne = null;
    if (g != null) for (Q in g.ref !== void 0 && (ne = g.ref), g.key !== void 0 && (q = "" + g.key), g) rt.call(g, Q) && !Oe.hasOwnProperty(Q) && (X[Q] = g[Q]);
    var b = arguments.length - 2;
    if (b === 1) X.children = V;
    else if (1 < b) {
      for (var ie = Array(b), Be = 0; Be < b; Be++) ie[Be] = arguments[Be + 2];
      X.children = ie;
    }
    if (d && d.defaultProps) for (Q in b = d.defaultProps, b) X[Q] === void 0 && (X[Q] = b[Q]);
    return { $$typeof: a, type: d, key: q, ref: ne, props: X, _owner: Re.current };
  }
  function Lt(d, g) {
    return { $$typeof: a, type: d.type, key: g, ref: d.ref, props: d.props, _owner: d._owner };
  }
  function wt(d) {
    return typeof d == "object" && d !== null && d.$$typeof === a;
  }
  function Gt(d) {
    var g = { "=": "=0", ":": "=2" };
    return "$" + d.replace(/[=:]/g, function(V) {
      return g[V];
    });
  }
  var dt = /\/+/g;
  function Ve(d, g) {
    return typeof d == "object" && d !== null && d.key != null ? Gt("" + d.key) : g.toString(36);
  }
  function lt(d, g, V, Q, X) {
    var q = typeof d;
    (q === "undefined" || q === "boolean") && (d = null);
    var ne = !1;
    if (d === null) ne = !0;
    else switch (q) {
      case "string":
      case "number":
        ne = !0;
        break;
      case "object":
        switch (d.$$typeof) {
          case a:
          case y:
            ne = !0;
        }
    }
    if (ne) return ne = d, X = X(ne), d = Q === "" ? "." + Ve(ne, 0) : Q, Ne(X) ? (V = "", d != null && (V = d.replace(dt, "$&/") + "/"), lt(X, g, V, "", function(Be) {
      return Be;
    })) : X != null && (wt(X) && (X = Lt(X, V + (!X.key || ne && ne.key === X.key ? "" : ("" + X.key).replace(dt, "$&/") + "/") + d)), g.push(X)), 1;
    if (ne = 0, Q = Q === "" ? "." : Q + ":", Ne(d)) for (var b = 0; b < d.length; b++) {
      q = d[b];
      var ie = Q + Ve(q, b);
      ne += lt(q, g, V, ie, X);
    }
    else if (ie = H(d), typeof ie == "function") for (d = ie.call(d), b = 0; !(q = d.next()).done; ) q = q.value, ie = Q + Ve(q, b++), ne += lt(q, g, V, ie, X);
    else if (q === "object") throw g = String(d), Error("Objects are not valid as a React child (found: " + (g === "[object Object]" ? "object with keys {" + Object.keys(d).join(", ") + "}" : g) + "). If you meant to render a collection of children, use an array instead.");
    return ne;
  }
  function pt(d, g, V) {
    if (d == null) return d;
    var Q = [], X = 0;
    return lt(d, Q, "", "", function(q) {
      return g.call(V, q, X++);
    }), Q;
  }
  function Me(d) {
    if (d._status === -1) {
      var g = d._result;
      g = g(), g.then(function(V) {
        (d._status === 0 || d._status === -1) && (d._status = 1, d._result = V);
      }, function(V) {
        (d._status === 0 || d._status === -1) && (d._status = 2, d._result = V);
      }), d._status === -1 && (d._status = 0, d._result = g);
    }
    if (d._status === 1) return d._result.default;
    throw d._result;
  }
  var ce = { current: null }, x = { transition: null }, U = { ReactCurrentDispatcher: ce, ReactCurrentBatchConfig: x, ReactCurrentOwner: Re };
  function L() {
    throw Error("act(...) is not supported in production builds of React.");
  }
  return W.Children = { map: pt, forEach: function(d, g, V) {
    pt(d, function() {
      g.apply(this, arguments);
    }, V);
  }, count: function(d) {
    var g = 0;
    return pt(d, function() {
      g++;
    }), g;
  }, toArray: function(d) {
    return pt(d, function(g) {
      return g;
    }) || [];
  }, only: function(d) {
    if (!wt(d)) throw Error("React.Children.only expected to receive a single React element child.");
    return d;
  } }, W.Component = J, W.Fragment = f, W.Profiler = j, W.PureComponent = _e, W.StrictMode = N, W.Suspense = D, W.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = U, W.act = L, W.cloneElement = function(d, g, V) {
    if (d == null) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + d + ".");
    var Q = Ee({}, d.props), X = d.key, q = d.ref, ne = d._owner;
    if (g != null) {
      if (g.ref !== void 0 && (q = g.ref, ne = Re.current), g.key !== void 0 && (X = "" + g.key), d.type && d.type.defaultProps) var b = d.type.defaultProps;
      for (ie in g) rt.call(g, ie) && !Oe.hasOwnProperty(ie) && (Q[ie] = g[ie] === void 0 && b !== void 0 ? b[ie] : g[ie]);
    }
    var ie = arguments.length - 2;
    if (ie === 1) Q.children = V;
    else if (1 < ie) {
      b = Array(ie);
      for (var Be = 0; Be < ie; Be++) b[Be] = arguments[Be + 2];
      Q.children = b;
    }
    return { $$typeof: a, type: d.type, key: X, ref: q, props: Q, _owner: ne };
  }, W.createContext = function(d) {
    return d = { $$typeof: C, _currentValue: d, _currentValue2: d, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null }, d.Provider = { $$typeof: T, _context: d }, d.Consumer = d;
  }, W.createElement = qe, W.createFactory = function(d) {
    var g = qe.bind(null, d);
    return g.type = d, g;
  }, W.createRef = function() {
    return { current: null };
  }, W.forwardRef = function(d) {
    return { $$typeof: F, render: d };
  }, W.isValidElement = wt, W.lazy = function(d) {
    return { $$typeof: O, _payload: { _status: -1, _result: d }, _init: Me };
  }, W.memo = function(d, g) {
    return { $$typeof: B, type: d, compare: g === void 0 ? null : g };
  }, W.startTransition = function(d) {
    var g = x.transition;
    x.transition = {};
    try {
      d();
    } finally {
      x.transition = g;
    }
  }, W.unstable_act = L, W.useCallback = function(d, g) {
    return ce.current.useCallback(d, g);
  }, W.useContext = function(d) {
    return ce.current.useContext(d);
  }, W.useDebugValue = function() {
  }, W.useDeferredValue = function(d) {
    return ce.current.useDeferredValue(d);
  }, W.useEffect = function(d, g) {
    return ce.current.useEffect(d, g);
  }, W.useId = function() {
    return ce.current.useId();
  }, W.useImperativeHandle = function(d, g, V) {
    return ce.current.useImperativeHandle(d, g, V);
  }, W.useInsertionEffect = function(d, g) {
    return ce.current.useInsertionEffect(d, g);
  }, W.useLayoutEffect = function(d, g) {
    return ce.current.useLayoutEffect(d, g);
  }, W.useMemo = function(d, g) {
    return ce.current.useMemo(d, g);
  }, W.useReducer = function(d, g, V) {
    return ce.current.useReducer(d, g, V);
  }, W.useRef = function(d) {
    return ce.current.useRef(d);
  }, W.useState = function(d) {
    return ce.current.useState(d);
  }, W.useSyncExternalStore = function(d, g, V) {
    return ce.current.useSyncExternalStore(d, g, V);
  }, W.useTransition = function() {
    return ce.current.useTransition();
  }, W.version = "18.3.1", W;
}
var Oa;
function Ai() {
  return Oa || (Oa = 1, Ri.exports = ad()), Ri.exports;
}
/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var Ma;
function cd() {
  if (Ma) return kr;
  Ma = 1;
  var a = Ai(), y = Symbol.for("react.element"), f = Symbol.for("react.fragment"), N = Object.prototype.hasOwnProperty, j = a.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, T = { key: !0, ref: !0, __self: !0, __source: !0 };
  function C(F, D, B) {
    var O, K = {}, H = null, Se = null;
    B !== void 0 && (H = "" + B), D.key !== void 0 && (H = "" + D.key), D.ref !== void 0 && (Se = D.ref);
    for (O in D) N.call(D, O) && !T.hasOwnProperty(O) && (K[O] = D[O]);
    if (F && F.defaultProps) for (O in D = F.defaultProps, D) K[O] === void 0 && (K[O] = D[O]);
    return { $$typeof: y, type: F, key: H, ref: Se, props: K, _owner: j.current };
  }
  return kr.Fragment = f, kr.jsx = C, kr.jsxs = C, kr;
}
var Aa;
function fd() {
  return Aa || (Aa = 1, Ti.exports = cd()), Ti.exports;
}
var E = fd(), ke = Ai(), Il = {}, Ii = { exports: {} }, He = {}, ji = { exports: {} }, Oi = {};
/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var Da;
function dd() {
  return Da || (Da = 1, (function(a) {
    function y(x, U) {
      var L = x.length;
      x.push(U);
      e: for (; 0 < L; ) {
        var d = L - 1 >>> 1, g = x[d];
        if (0 < j(g, U)) x[d] = U, x[L] = g, L = d;
        else break e;
      }
    }
    function f(x) {
      return x.length === 0 ? null : x[0];
    }
    function N(x) {
      if (x.length === 0) return null;
      var U = x[0], L = x.pop();
      if (L !== U) {
        x[0] = L;
        e: for (var d = 0, g = x.length, V = g >>> 1; d < V; ) {
          var Q = 2 * (d + 1) - 1, X = x[Q], q = Q + 1, ne = x[q];
          if (0 > j(X, L)) q < g && 0 > j(ne, X) ? (x[d] = ne, x[q] = L, d = q) : (x[d] = X, x[Q] = L, d = Q);
          else if (q < g && 0 > j(ne, L)) x[d] = ne, x[q] = L, d = q;
          else break e;
        }
      }
      return U;
    }
    function j(x, U) {
      var L = x.sortIndex - U.sortIndex;
      return L !== 0 ? L : x.id - U.id;
    }
    if (typeof performance == "object" && typeof performance.now == "function") {
      var T = performance;
      a.unstable_now = function() {
        return T.now();
      };
    } else {
      var C = Date, F = C.now();
      a.unstable_now = function() {
        return C.now() - F;
      };
    }
    var D = [], B = [], O = 1, K = null, H = 3, Se = !1, Ee = !1, te = !1, J = typeof setTimeout == "function" ? setTimeout : null, Y = typeof clearTimeout == "function" ? clearTimeout : null, _e = typeof setImmediate < "u" ? setImmediate : null;
    typeof navigator < "u" && navigator.scheduling !== void 0 && navigator.scheduling.isInputPending !== void 0 && navigator.scheduling.isInputPending.bind(navigator.scheduling);
    function Ke(x) {
      for (var U = f(B); U !== null; ) {
        if (U.callback === null) N(B);
        else if (U.startTime <= x) N(B), U.sortIndex = U.expirationTime, y(D, U);
        else break;
        U = f(B);
      }
    }
    function Ne(x) {
      if (te = !1, Ke(x), !Ee) if (f(D) !== null) Ee = !0, Me(rt);
      else {
        var U = f(B);
        U !== null && ce(Ne, U.startTime - x);
      }
    }
    function rt(x, U) {
      Ee = !1, te && (te = !1, Y(qe), qe = -1), Se = !0;
      var L = H;
      try {
        for (Ke(U), K = f(D); K !== null && (!(K.expirationTime > U) || x && !Gt()); ) {
          var d = K.callback;
          if (typeof d == "function") {
            K.callback = null, H = K.priorityLevel;
            var g = d(K.expirationTime <= U);
            U = a.unstable_now(), typeof g == "function" ? K.callback = g : K === f(D) && N(D), Ke(U);
          } else N(D);
          K = f(D);
        }
        if (K !== null) var V = !0;
        else {
          var Q = f(B);
          Q !== null && ce(Ne, Q.startTime - U), V = !1;
        }
        return V;
      } finally {
        K = null, H = L, Se = !1;
      }
    }
    var Re = !1, Oe = null, qe = -1, Lt = 5, wt = -1;
    function Gt() {
      return !(a.unstable_now() - wt < Lt);
    }
    function dt() {
      if (Oe !== null) {
        var x = a.unstable_now();
        wt = x;
        var U = !0;
        try {
          U = Oe(!0, x);
        } finally {
          U ? Ve() : (Re = !1, Oe = null);
        }
      } else Re = !1;
    }
    var Ve;
    if (typeof _e == "function") Ve = function() {
      _e(dt);
    };
    else if (typeof MessageChannel < "u") {
      var lt = new MessageChannel(), pt = lt.port2;
      lt.port1.onmessage = dt, Ve = function() {
        pt.postMessage(null);
      };
    } else Ve = function() {
      J(dt, 0);
    };
    function Me(x) {
      Oe = x, Re || (Re = !0, Ve());
    }
    function ce(x, U) {
      qe = J(function() {
        x(a.unstable_now());
      }, U);
    }
    a.unstable_IdlePriority = 5, a.unstable_ImmediatePriority = 1, a.unstable_LowPriority = 4, a.unstable_NormalPriority = 3, a.unstable_Profiling = null, a.unstable_UserBlockingPriority = 2, a.unstable_cancelCallback = function(x) {
      x.callback = null;
    }, a.unstable_continueExecution = function() {
      Ee || Se || (Ee = !0, Me(rt));
    }, a.unstable_forceFrameRate = function(x) {
      0 > x || 125 < x ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : Lt = 0 < x ? Math.floor(1e3 / x) : 5;
    }, a.unstable_getCurrentPriorityLevel = function() {
      return H;
    }, a.unstable_getFirstCallbackNode = function() {
      return f(D);
    }, a.unstable_next = function(x) {
      switch (H) {
        case 1:
        case 2:
        case 3:
          var U = 3;
          break;
        default:
          U = H;
      }
      var L = H;
      H = U;
      try {
        return x();
      } finally {
        H = L;
      }
    }, a.unstable_pauseExecution = function() {
    }, a.unstable_requestPaint = function() {
    }, a.unstable_runWithPriority = function(x, U) {
      switch (x) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          x = 3;
      }
      var L = H;
      H = x;
      try {
        return U();
      } finally {
        H = L;
      }
    }, a.unstable_scheduleCallback = function(x, U, L) {
      var d = a.unstable_now();
      switch (typeof L == "object" && L !== null ? (L = L.delay, L = typeof L == "number" && 0 < L ? d + L : d) : L = d, x) {
        case 1:
          var g = -1;
          break;
        case 2:
          g = 250;
          break;
        case 5:
          g = 1073741823;
          break;
        case 4:
          g = 1e4;
          break;
        default:
          g = 5e3;
      }
      return g = L + g, x = { id: O++, callback: U, priorityLevel: x, startTime: L, expirationTime: g, sortIndex: -1 }, L > d ? (x.sortIndex = L, y(B, x), f(D) === null && x === f(B) && (te ? (Y(qe), qe = -1) : te = !0, ce(Ne, L - d))) : (x.sortIndex = g, y(D, x), Ee || Se || (Ee = !0, Me(rt))), x;
    }, a.unstable_shouldYield = Gt, a.unstable_wrapCallback = function(x) {
      var U = H;
      return function() {
        var L = H;
        H = U;
        try {
          return x.apply(this, arguments);
        } finally {
          H = L;
        }
      };
    };
  })(Oi)), Oi;
}
var Fa;
function pd() {
  return Fa || (Fa = 1, ji.exports = dd()), ji.exports;
}
/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var Ua;
function md() {
  if (Ua) return He;
  Ua = 1;
  var a = Ai(), y = pd();
  function f(e) {
    for (var t = "https://reactjs.org/docs/error-decoder.html?invariant=" + e, n = 1; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
    return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  var N = /* @__PURE__ */ new Set(), j = {};
  function T(e, t) {
    C(e, t), C(e + "Capture", t);
  }
  function C(e, t) {
    for (j[e] = t, e = 0; e < t.length; e++) N.add(t[e]);
  }
  var F = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), D = Object.prototype.hasOwnProperty, B = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, O = {}, K = {};
  function H(e) {
    return D.call(K, e) ? !0 : D.call(O, e) ? !1 : B.test(e) ? K[e] = !0 : (O[e] = !0, !1);
  }
  function Se(e, t, n, r) {
    if (n !== null && n.type === 0) return !1;
    switch (typeof t) {
      case "function":
      case "symbol":
        return !0;
      case "boolean":
        return r ? !1 : n !== null ? !n.acceptsBooleans : (e = e.toLowerCase().slice(0, 5), e !== "data-" && e !== "aria-");
      default:
        return !1;
    }
  }
  function Ee(e, t, n, r) {
    if (t === null || typeof t > "u" || Se(e, t, n, r)) return !0;
    if (r) return !1;
    if (n !== null) switch (n.type) {
      case 3:
        return !t;
      case 4:
        return t === !1;
      case 5:
        return isNaN(t);
      case 6:
        return isNaN(t) || 1 > t;
    }
    return !1;
  }
  function te(e, t, n, r, l, o, i) {
    this.acceptsBooleans = t === 2 || t === 3 || t === 4, this.attributeName = r, this.attributeNamespace = l, this.mustUseProperty = n, this.propertyName = e, this.type = t, this.sanitizeURL = o, this.removeEmptyString = i;
  }
  var J = {};
  "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e) {
    J[e] = new te(e, 0, !1, e, null, !1, !1);
  }), [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(e) {
    var t = e[0];
    J[t] = new te(t, 1, !1, e[1], null, !1, !1);
  }), ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(e) {
    J[e] = new te(e, 2, !1, e.toLowerCase(), null, !1, !1);
  }), ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(e) {
    J[e] = new te(e, 2, !1, e, null, !1, !1);
  }), "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e) {
    J[e] = new te(e, 3, !1, e.toLowerCase(), null, !1, !1);
  }), ["checked", "multiple", "muted", "selected"].forEach(function(e) {
    J[e] = new te(e, 3, !0, e, null, !1, !1);
  }), ["capture", "download"].forEach(function(e) {
    J[e] = new te(e, 4, !1, e, null, !1, !1);
  }), ["cols", "rows", "size", "span"].forEach(function(e) {
    J[e] = new te(e, 6, !1, e, null, !1, !1);
  }), ["rowSpan", "start"].forEach(function(e) {
    J[e] = new te(e, 5, !1, e.toLowerCase(), null, !1, !1);
  });
  var Y = /[\-:]([a-z])/g;
  function _e(e) {
    return e[1].toUpperCase();
  }
  "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e) {
    var t = e.replace(
      Y,
      _e
    );
    J[t] = new te(t, 1, !1, e, null, !1, !1);
  }), "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e) {
    var t = e.replace(Y, _e);
    J[t] = new te(t, 1, !1, e, "http://www.w3.org/1999/xlink", !1, !1);
  }), ["xml:base", "xml:lang", "xml:space"].forEach(function(e) {
    var t = e.replace(Y, _e);
    J[t] = new te(t, 1, !1, e, "http://www.w3.org/XML/1998/namespace", !1, !1);
  }), ["tabIndex", "crossOrigin"].forEach(function(e) {
    J[e] = new te(e, 1, !1, e.toLowerCase(), null, !1, !1);
  }), J.xlinkHref = new te("xlinkHref", 1, !1, "xlink:href", "http://www.w3.org/1999/xlink", !0, !1), ["src", "href", "action", "formAction"].forEach(function(e) {
    J[e] = new te(e, 1, !1, e.toLowerCase(), null, !0, !0);
  });
  function Ke(e, t, n, r) {
    var l = J.hasOwnProperty(t) ? J[t] : null;
    (l !== null ? l.type !== 0 : r || !(2 < t.length) || t[0] !== "o" && t[0] !== "O" || t[1] !== "n" && t[1] !== "N") && (Ee(t, n, l, r) && (n = null), r || l === null ? H(t) && (n === null ? e.removeAttribute(t) : e.setAttribute(t, "" + n)) : l.mustUseProperty ? e[l.propertyName] = n === null ? l.type === 3 ? !1 : "" : n : (t = l.attributeName, r = l.attributeNamespace, n === null ? e.removeAttribute(t) : (l = l.type, n = l === 3 || l === 4 && n === !0 ? "" : "" + n, r ? e.setAttributeNS(r, t, n) : e.setAttribute(t, n))));
  }
  var Ne = a.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, rt = Symbol.for("react.element"), Re = Symbol.for("react.portal"), Oe = Symbol.for("react.fragment"), qe = Symbol.for("react.strict_mode"), Lt = Symbol.for("react.profiler"), wt = Symbol.for("react.provider"), Gt = Symbol.for("react.context"), dt = Symbol.for("react.forward_ref"), Ve = Symbol.for("react.suspense"), lt = Symbol.for("react.suspense_list"), pt = Symbol.for("react.memo"), Me = Symbol.for("react.lazy"), ce = Symbol.for("react.offscreen"), x = Symbol.iterator;
  function U(e) {
    return e === null || typeof e != "object" ? null : (e = x && e[x] || e["@@iterator"], typeof e == "function" ? e : null);
  }
  var L = Object.assign, d;
  function g(e) {
    if (d === void 0) try {
      throw Error();
    } catch (n) {
      var t = n.stack.trim().match(/\n( *(at )?)/);
      d = t && t[1] || "";
    }
    return `
` + d + e;
  }
  var V = !1;
  function Q(e, t) {
    if (!e || V) return "";
    V = !0;
    var n = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      if (t) if (t = function() {
        throw Error();
      }, Object.defineProperty(t.prototype, "props", { set: function() {
        throw Error();
      } }), typeof Reflect == "object" && Reflect.construct) {
        try {
          Reflect.construct(t, []);
        } catch (h) {
          var r = h;
        }
        Reflect.construct(e, [], t);
      } else {
        try {
          t.call();
        } catch (h) {
          r = h;
        }
        e.call(t.prototype);
      }
      else {
        try {
          throw Error();
        } catch (h) {
          r = h;
        }
        e();
      }
    } catch (h) {
      if (h && r && typeof h.stack == "string") {
        for (var l = h.stack.split(`
`), o = r.stack.split(`
`), i = l.length - 1, u = o.length - 1; 1 <= i && 0 <= u && l[i] !== o[u]; ) u--;
        for (; 1 <= i && 0 <= u; i--, u--) if (l[i] !== o[u]) {
          if (i !== 1 || u !== 1)
            do
              if (i--, u--, 0 > u || l[i] !== o[u]) {
                var s = `
` + l[i].replace(" at new ", " at ");
                return e.displayName && s.includes("<anonymous>") && (s = s.replace("<anonymous>", e.displayName)), s;
              }
            while (1 <= i && 0 <= u);
          break;
        }
      }
    } finally {
      V = !1, Error.prepareStackTrace = n;
    }
    return (e = e ? e.displayName || e.name : "") ? g(e) : "";
  }
  function X(e) {
    switch (e.tag) {
      case 5:
        return g(e.type);
      case 16:
        return g("Lazy");
      case 13:
        return g("Suspense");
      case 19:
        return g("SuspenseList");
      case 0:
      case 2:
      case 15:
        return e = Q(e.type, !1), e;
      case 11:
        return e = Q(e.type.render, !1), e;
      case 1:
        return e = Q(e.type, !0), e;
      default:
        return "";
    }
  }
  function q(e) {
    if (e == null) return null;
    if (typeof e == "function") return e.displayName || e.name || null;
    if (typeof e == "string") return e;
    switch (e) {
      case Oe:
        return "Fragment";
      case Re:
        return "Portal";
      case Lt:
        return "Profiler";
      case qe:
        return "StrictMode";
      case Ve:
        return "Suspense";
      case lt:
        return "SuspenseList";
    }
    if (typeof e == "object") switch (e.$$typeof) {
      case Gt:
        return (e.displayName || "Context") + ".Consumer";
      case wt:
        return (e._context.displayName || "Context") + ".Provider";
      case dt:
        var t = e.render;
        return e = e.displayName, e || (e = t.displayName || t.name || "", e = e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef"), e;
      case pt:
        return t = e.displayName || null, t !== null ? t : q(e.type) || "Memo";
      case Me:
        t = e._payload, e = e._init;
        try {
          return q(e(t));
        } catch {
        }
    }
    return null;
  }
  function ne(e) {
    var t = e.type;
    switch (e.tag) {
      case 24:
        return "Cache";
      case 9:
        return (t.displayName || "Context") + ".Consumer";
      case 10:
        return (t._context.displayName || "Context") + ".Provider";
      case 18:
        return "DehydratedFragment";
      case 11:
        return e = t.render, e = e.displayName || e.name || "", t.displayName || (e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef");
      case 7:
        return "Fragment";
      case 5:
        return t;
      case 4:
        return "Portal";
      case 3:
        return "Root";
      case 6:
        return "Text";
      case 16:
        return q(t);
      case 8:
        return t === qe ? "StrictMode" : "Mode";
      case 22:
        return "Offscreen";
      case 12:
        return "Profiler";
      case 21:
        return "Scope";
      case 13:
        return "Suspense";
      case 19:
        return "SuspenseList";
      case 25:
        return "TracingMarker";
      case 1:
      case 0:
      case 17:
      case 2:
      case 14:
      case 15:
        if (typeof t == "function") return t.displayName || t.name || null;
        if (typeof t == "string") return t;
    }
    return null;
  }
  function b(e) {
    switch (typeof e) {
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return e;
      case "object":
        return e;
      default:
        return "";
    }
  }
  function ie(e) {
    var t = e.type;
    return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
  }
  function Be(e) {
    var t = ie(e) ? "checked" : "value", n = Object.getOwnPropertyDescriptor(e.constructor.prototype, t), r = "" + e[t];
    if (!e.hasOwnProperty(t) && typeof n < "u" && typeof n.get == "function" && typeof n.set == "function") {
      var l = n.get, o = n.set;
      return Object.defineProperty(e, t, { configurable: !0, get: function() {
        return l.call(this);
      }, set: function(i) {
        r = "" + i, o.call(this, i);
      } }), Object.defineProperty(e, t, { enumerable: n.enumerable }), { getValue: function() {
        return r;
      }, setValue: function(i) {
        r = "" + i;
      }, stopTracking: function() {
        e._valueTracker = null, delete e[t];
      } };
    }
  }
  function Er(e) {
    e._valueTracker || (e._valueTracker = Be(e));
  }
  function Fi(e) {
    if (!e) return !1;
    var t = e._valueTracker;
    if (!t) return !0;
    var n = t.getValue(), r = "";
    return e && (r = ie(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n ? (t.setValue(e), !0) : !1;
  }
  function xr(e) {
    if (e = e || (typeof document < "u" ? document : void 0), typeof e > "u") return null;
    try {
      return e.activeElement || e.body;
    } catch {
      return e.body;
    }
  }
  function Al(e, t) {
    var n = t.checked;
    return L({}, t, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: n ?? e._wrapperState.initialChecked });
  }
  function Ui(e, t) {
    var n = t.defaultValue == null ? "" : t.defaultValue, r = t.checked != null ? t.checked : t.defaultChecked;
    n = b(t.value != null ? t.value : n), e._wrapperState = { initialChecked: r, initialValue: n, controlled: t.type === "checkbox" || t.type === "radio" ? t.checked != null : t.value != null };
  }
  function $i(e, t) {
    t = t.checked, t != null && Ke(e, "checked", t, !1);
  }
  function Dl(e, t) {
    $i(e, t);
    var n = b(t.value), r = t.type;
    if (n != null) r === "number" ? (n === 0 && e.value === "" || e.value != n) && (e.value = "" + n) : e.value !== "" + n && (e.value = "" + n);
    else if (r === "submit" || r === "reset") {
      e.removeAttribute("value");
      return;
    }
    t.hasOwnProperty("value") ? Fl(e, t.type, n) : t.hasOwnProperty("defaultValue") && Fl(e, t.type, b(t.defaultValue)), t.checked == null && t.defaultChecked != null && (e.defaultChecked = !!t.defaultChecked);
  }
  function Hi(e, t, n) {
    if (t.hasOwnProperty("value") || t.hasOwnProperty("defaultValue")) {
      var r = t.type;
      if (!(r !== "submit" && r !== "reset" || t.value !== void 0 && t.value !== null)) return;
      t = "" + e._wrapperState.initialValue, n || t === e.value || (e.value = t), e.defaultValue = t;
    }
    n = e.name, n !== "" && (e.name = ""), e.defaultChecked = !!e._wrapperState.initialChecked, n !== "" && (e.name = n);
  }
  function Fl(e, t, n) {
    (t !== "number" || xr(e.ownerDocument) !== e) && (n == null ? e.defaultValue = "" + e._wrapperState.initialValue : e.defaultValue !== "" + n && (e.defaultValue = "" + n));
  }
  var Mn = Array.isArray;
  function an(e, t, n, r) {
    if (e = e.options, t) {
      t = {};
      for (var l = 0; l < n.length; l++) t["$" + n[l]] = !0;
      for (n = 0; n < e.length; n++) l = t.hasOwnProperty("$" + e[n].value), e[n].selected !== l && (e[n].selected = l), l && r && (e[n].defaultSelected = !0);
    } else {
      for (n = "" + b(n), t = null, l = 0; l < e.length; l++) {
        if (e[l].value === n) {
          e[l].selected = !0, r && (e[l].defaultSelected = !0);
          return;
        }
        t !== null || e[l].disabled || (t = e[l]);
      }
      t !== null && (t.selected = !0);
    }
  }
  function Ul(e, t) {
    if (t.dangerouslySetInnerHTML != null) throw Error(f(91));
    return L({}, t, { value: void 0, defaultValue: void 0, children: "" + e._wrapperState.initialValue });
  }
  function Ki(e, t) {
    var n = t.value;
    if (n == null) {
      if (n = t.children, t = t.defaultValue, n != null) {
        if (t != null) throw Error(f(92));
        if (Mn(n)) {
          if (1 < n.length) throw Error(f(93));
          n = n[0];
        }
        t = n;
      }
      t == null && (t = ""), n = t;
    }
    e._wrapperState = { initialValue: b(n) };
  }
  function Vi(e, t) {
    var n = b(t.value), r = b(t.defaultValue);
    n != null && (n = "" + n, n !== e.value && (e.value = n), t.defaultValue == null && e.defaultValue !== n && (e.defaultValue = n)), r != null && (e.defaultValue = "" + r);
  }
  function Bi(e) {
    var t = e.textContent;
    t === e._wrapperState.initialValue && t !== "" && t !== null && (e.value = t);
  }
  function Wi(e) {
    switch (e) {
      case "svg":
        return "http://www.w3.org/2000/svg";
      case "math":
        return "http://www.w3.org/1998/Math/MathML";
      default:
        return "http://www.w3.org/1999/xhtml";
    }
  }
  function $l(e, t) {
    return e == null || e === "http://www.w3.org/1999/xhtml" ? Wi(t) : e === "http://www.w3.org/2000/svg" && t === "foreignObject" ? "http://www.w3.org/1999/xhtml" : e;
  }
  var Cr, Qi = (function(e) {
    return typeof MSApp < "u" && MSApp.execUnsafeLocalFunction ? function(t, n, r, l) {
      MSApp.execUnsafeLocalFunction(function() {
        return e(t, n, r, l);
      });
    } : e;
  })(function(e, t) {
    if (e.namespaceURI !== "http://www.w3.org/2000/svg" || "innerHTML" in e) e.innerHTML = t;
    else {
      for (Cr = Cr || document.createElement("div"), Cr.innerHTML = "<svg>" + t.valueOf().toString() + "</svg>", t = Cr.firstChild; e.firstChild; ) e.removeChild(e.firstChild);
      for (; t.firstChild; ) e.appendChild(t.firstChild);
    }
  });
  function An(e, t) {
    if (t) {
      var n = e.firstChild;
      if (n && n === e.lastChild && n.nodeType === 3) {
        n.nodeValue = t;
        return;
      }
    }
    e.textContent = t;
  }
  var Dn = {
    animationIterationCount: !0,
    aspectRatio: !0,
    borderImageOutset: !0,
    borderImageSlice: !0,
    borderImageWidth: !0,
    boxFlex: !0,
    boxFlexGroup: !0,
    boxOrdinalGroup: !0,
    columnCount: !0,
    columns: !0,
    flex: !0,
    flexGrow: !0,
    flexPositive: !0,
    flexShrink: !0,
    flexNegative: !0,
    flexOrder: !0,
    gridArea: !0,
    gridRow: !0,
    gridRowEnd: !0,
    gridRowSpan: !0,
    gridRowStart: !0,
    gridColumn: !0,
    gridColumnEnd: !0,
    gridColumnSpan: !0,
    gridColumnStart: !0,
    fontWeight: !0,
    lineClamp: !0,
    lineHeight: !0,
    opacity: !0,
    order: !0,
    orphans: !0,
    tabSize: !0,
    widows: !0,
    zIndex: !0,
    zoom: !0,
    fillOpacity: !0,
    floodOpacity: !0,
    stopOpacity: !0,
    strokeDasharray: !0,
    strokeDashoffset: !0,
    strokeMiterlimit: !0,
    strokeOpacity: !0,
    strokeWidth: !0
  }, oc = ["Webkit", "ms", "Moz", "O"];
  Object.keys(Dn).forEach(function(e) {
    oc.forEach(function(t) {
      t = t + e.charAt(0).toUpperCase() + e.substring(1), Dn[t] = Dn[e];
    });
  });
  function Yi(e, t, n) {
    return t == null || typeof t == "boolean" || t === "" ? "" : n || typeof t != "number" || t === 0 || Dn.hasOwnProperty(e) && Dn[e] ? ("" + t).trim() : t + "px";
  }
  function Gi(e, t) {
    e = e.style;
    for (var n in t) if (t.hasOwnProperty(n)) {
      var r = n.indexOf("--") === 0, l = Yi(n, t[n], r);
      n === "float" && (n = "cssFloat"), r ? e.setProperty(n, l) : e[n] = l;
    }
  }
  var ic = L({ menuitem: !0 }, { area: !0, base: !0, br: !0, col: !0, embed: !0, hr: !0, img: !0, input: !0, keygen: !0, link: !0, meta: !0, param: !0, source: !0, track: !0, wbr: !0 });
  function Hl(e, t) {
    if (t) {
      if (ic[e] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(f(137, e));
      if (t.dangerouslySetInnerHTML != null) {
        if (t.children != null) throw Error(f(60));
        if (typeof t.dangerouslySetInnerHTML != "object" || !("__html" in t.dangerouslySetInnerHTML)) throw Error(f(61));
      }
      if (t.style != null && typeof t.style != "object") throw Error(f(62));
    }
  }
  function Kl(e, t) {
    if (e.indexOf("-") === -1) return typeof t.is == "string";
    switch (e) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return !1;
      default:
        return !0;
    }
  }
  var Vl = null;
  function Bl(e) {
    return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
  }
  var Wl = null, cn = null, fn = null;
  function Xi(e) {
    if (e = or(e)) {
      if (typeof Wl != "function") throw Error(f(280));
      var t = e.stateNode;
      t && (t = Yr(t), Wl(e.stateNode, e.type, t));
    }
  }
  function qi(e) {
    cn ? fn ? fn.push(e) : fn = [e] : cn = e;
  }
  function Zi() {
    if (cn) {
      var e = cn, t = fn;
      if (fn = cn = null, Xi(e), t) for (e = 0; e < t.length; e++) Xi(t[e]);
    }
  }
  function Ji(e, t) {
    return e(t);
  }
  function bi() {
  }
  var Ql = !1;
  function eu(e, t, n) {
    if (Ql) return e(t, n);
    Ql = !0;
    try {
      return Ji(e, t, n);
    } finally {
      Ql = !1, (cn !== null || fn !== null) && (bi(), Zi());
    }
  }
  function Fn(e, t) {
    var n = e.stateNode;
    if (n === null) return null;
    var r = Yr(n);
    if (r === null) return null;
    n = r[t];
    e: switch (t) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (r = !r.disabled) || (e = e.type, r = !(e === "button" || e === "input" || e === "select" || e === "textarea")), e = !r;
        break e;
      default:
        e = !1;
    }
    if (e) return null;
    if (n && typeof n != "function") throw Error(f(231, t, typeof n));
    return n;
  }
  var Yl = !1;
  if (F) try {
    var Un = {};
    Object.defineProperty(Un, "passive", { get: function() {
      Yl = !0;
    } }), window.addEventListener("test", Un, Un), window.removeEventListener("test", Un, Un);
  } catch {
    Yl = !1;
  }
  function uc(e, t, n, r, l, o, i, u, s) {
    var h = Array.prototype.slice.call(arguments, 3);
    try {
      t.apply(n, h);
    } catch (w) {
      this.onError(w);
    }
  }
  var $n = !1, _r = null, Nr = !1, Gl = null, sc = { onError: function(e) {
    $n = !0, _r = e;
  } };
  function ac(e, t, n, r, l, o, i, u, s) {
    $n = !1, _r = null, uc.apply(sc, arguments);
  }
  function cc(e, t, n, r, l, o, i, u, s) {
    if (ac.apply(this, arguments), $n) {
      if ($n) {
        var h = _r;
        $n = !1, _r = null;
      } else throw Error(f(198));
      Nr || (Nr = !0, Gl = h);
    }
  }
  function Xt(e) {
    var t = e, n = e;
    if (e.alternate) for (; t.return; ) t = t.return;
    else {
      e = t;
      do
        t = e, (t.flags & 4098) !== 0 && (n = t.return), e = t.return;
      while (e);
    }
    return t.tag === 3 ? n : null;
  }
  function tu(e) {
    if (e.tag === 13) {
      var t = e.memoizedState;
      if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function nu(e) {
    if (Xt(e) !== e) throw Error(f(188));
  }
  function fc(e) {
    var t = e.alternate;
    if (!t) {
      if (t = Xt(e), t === null) throw Error(f(188));
      return t !== e ? null : e;
    }
    for (var n = e, r = t; ; ) {
      var l = n.return;
      if (l === null) break;
      var o = l.alternate;
      if (o === null) {
        if (r = l.return, r !== null) {
          n = r;
          continue;
        }
        break;
      }
      if (l.child === o.child) {
        for (o = l.child; o; ) {
          if (o === n) return nu(l), e;
          if (o === r) return nu(l), t;
          o = o.sibling;
        }
        throw Error(f(188));
      }
      if (n.return !== r.return) n = l, r = o;
      else {
        for (var i = !1, u = l.child; u; ) {
          if (u === n) {
            i = !0, n = l, r = o;
            break;
          }
          if (u === r) {
            i = !0, r = l, n = o;
            break;
          }
          u = u.sibling;
        }
        if (!i) {
          for (u = o.child; u; ) {
            if (u === n) {
              i = !0, n = o, r = l;
              break;
            }
            if (u === r) {
              i = !0, r = o, n = l;
              break;
            }
            u = u.sibling;
          }
          if (!i) throw Error(f(189));
        }
      }
      if (n.alternate !== r) throw Error(f(190));
    }
    if (n.tag !== 3) throw Error(f(188));
    return n.stateNode.current === n ? e : t;
  }
  function ru(e) {
    return e = fc(e), e !== null ? lu(e) : null;
  }
  function lu(e) {
    if (e.tag === 5 || e.tag === 6) return e;
    for (e = e.child; e !== null; ) {
      var t = lu(e);
      if (t !== null) return t;
      e = e.sibling;
    }
    return null;
  }
  var ou = y.unstable_scheduleCallback, iu = y.unstable_cancelCallback, dc = y.unstable_shouldYield, pc = y.unstable_requestPaint, de = y.unstable_now, mc = y.unstable_getCurrentPriorityLevel, Xl = y.unstable_ImmediatePriority, uu = y.unstable_UserBlockingPriority, Pr = y.unstable_NormalPriority, hc = y.unstable_LowPriority, su = y.unstable_IdlePriority, Lr = null, mt = null;
  function vc(e) {
    if (mt && typeof mt.onCommitFiberRoot == "function") try {
      mt.onCommitFiberRoot(Lr, e, void 0, (e.current.flags & 128) === 128);
    } catch {
    }
  }
  var ot = Math.clz32 ? Math.clz32 : wc, yc = Math.log, gc = Math.LN2;
  function wc(e) {
    return e >>>= 0, e === 0 ? 32 : 31 - (yc(e) / gc | 0) | 0;
  }
  var zr = 64, Tr = 4194304;
  function Hn(e) {
    switch (e & -e) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return e & 4194240;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
      case 67108864:
        return e & 130023424;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 1073741824;
      default:
        return e;
    }
  }
  function Rr(e, t) {
    var n = e.pendingLanes;
    if (n === 0) return 0;
    var r = 0, l = e.suspendedLanes, o = e.pingedLanes, i = n & 268435455;
    if (i !== 0) {
      var u = i & ~l;
      u !== 0 ? r = Hn(u) : (o &= i, o !== 0 && (r = Hn(o)));
    } else i = n & ~l, i !== 0 ? r = Hn(i) : o !== 0 && (r = Hn(o));
    if (r === 0) return 0;
    if (t !== 0 && t !== r && (t & l) === 0 && (l = r & -r, o = t & -t, l >= o || l === 16 && (o & 4194240) !== 0)) return t;
    if ((r & 4) !== 0 && (r |= n & 16), t = e.entangledLanes, t !== 0) for (e = e.entanglements, t &= r; 0 < t; ) n = 31 - ot(t), l = 1 << n, r |= e[n], t &= ~l;
    return r;
  }
  function kc(e, t) {
    switch (e) {
      case 1:
      case 2:
      case 4:
        return t + 250;
      case 8:
      case 16:
      case 32:
      case 64:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return t + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
      case 67108864:
        return -1;
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function Sc(e, t) {
    for (var n = e.suspendedLanes, r = e.pingedLanes, l = e.expirationTimes, o = e.pendingLanes; 0 < o; ) {
      var i = 31 - ot(o), u = 1 << i, s = l[i];
      s === -1 ? ((u & n) === 0 || (u & r) !== 0) && (l[i] = kc(u, t)) : s <= t && (e.expiredLanes |= u), o &= ~u;
    }
  }
  function ql(e) {
    return e = e.pendingLanes & -1073741825, e !== 0 ? e : e & 1073741824 ? 1073741824 : 0;
  }
  function au() {
    var e = zr;
    return zr <<= 1, (zr & 4194240) === 0 && (zr = 64), e;
  }
  function Zl(e) {
    for (var t = [], n = 0; 31 > n; n++) t.push(e);
    return t;
  }
  function Kn(e, t, n) {
    e.pendingLanes |= t, t !== 536870912 && (e.suspendedLanes = 0, e.pingedLanes = 0), e = e.eventTimes, t = 31 - ot(t), e[t] = n;
  }
  function Ec(e, t) {
    var n = e.pendingLanes & ~t;
    e.pendingLanes = t, e.suspendedLanes = 0, e.pingedLanes = 0, e.expiredLanes &= t, e.mutableReadLanes &= t, e.entangledLanes &= t, t = e.entanglements;
    var r = e.eventTimes;
    for (e = e.expirationTimes; 0 < n; ) {
      var l = 31 - ot(n), o = 1 << l;
      t[l] = 0, r[l] = -1, e[l] = -1, n &= ~o;
    }
  }
  function Jl(e, t) {
    var n = e.entangledLanes |= t;
    for (e = e.entanglements; n; ) {
      var r = 31 - ot(n), l = 1 << r;
      l & t | e[r] & t && (e[r] |= t), n &= ~l;
    }
  }
  var ee = 0;
  function cu(e) {
    return e &= -e, 1 < e ? 4 < e ? (e & 268435455) !== 0 ? 16 : 536870912 : 4 : 1;
  }
  var fu, bl, du, pu, mu, eo = !1, Ir = [], zt = null, Tt = null, Rt = null, Vn = /* @__PURE__ */ new Map(), Bn = /* @__PURE__ */ new Map(), It = [], xc = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
  function hu(e, t) {
    switch (e) {
      case "focusin":
      case "focusout":
        zt = null;
        break;
      case "dragenter":
      case "dragleave":
        Tt = null;
        break;
      case "mouseover":
      case "mouseout":
        Rt = null;
        break;
      case "pointerover":
      case "pointerout":
        Vn.delete(t.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        Bn.delete(t.pointerId);
    }
  }
  function Wn(e, t, n, r, l, o) {
    return e === null || e.nativeEvent !== o ? (e = { blockedOn: t, domEventName: n, eventSystemFlags: r, nativeEvent: o, targetContainers: [l] }, t !== null && (t = or(t), t !== null && bl(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, l !== null && t.indexOf(l) === -1 && t.push(l), e);
  }
  function Cc(e, t, n, r, l) {
    switch (t) {
      case "focusin":
        return zt = Wn(zt, e, t, n, r, l), !0;
      case "dragenter":
        return Tt = Wn(Tt, e, t, n, r, l), !0;
      case "mouseover":
        return Rt = Wn(Rt, e, t, n, r, l), !0;
      case "pointerover":
        var o = l.pointerId;
        return Vn.set(o, Wn(Vn.get(o) || null, e, t, n, r, l)), !0;
      case "gotpointercapture":
        return o = l.pointerId, Bn.set(o, Wn(Bn.get(o) || null, e, t, n, r, l)), !0;
    }
    return !1;
  }
  function vu(e) {
    var t = qt(e.target);
    if (t !== null) {
      var n = Xt(t);
      if (n !== null) {
        if (t = n.tag, t === 13) {
          if (t = tu(n), t !== null) {
            e.blockedOn = t, mu(e.priority, function() {
              du(n);
            });
            return;
          }
        } else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
          e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
          return;
        }
      }
    }
    e.blockedOn = null;
  }
  function jr(e) {
    if (e.blockedOn !== null) return !1;
    for (var t = e.targetContainers; 0 < t.length; ) {
      var n = no(e.domEventName, e.eventSystemFlags, t[0], e.nativeEvent);
      if (n === null) {
        n = e.nativeEvent;
        var r = new n.constructor(n.type, n);
        Vl = r, n.target.dispatchEvent(r), Vl = null;
      } else return t = or(n), t !== null && bl(t), e.blockedOn = n, !1;
      t.shift();
    }
    return !0;
  }
  function yu(e, t, n) {
    jr(e) && n.delete(t);
  }
  function _c() {
    eo = !1, zt !== null && jr(zt) && (zt = null), Tt !== null && jr(Tt) && (Tt = null), Rt !== null && jr(Rt) && (Rt = null), Vn.forEach(yu), Bn.forEach(yu);
  }
  function Qn(e, t) {
    e.blockedOn === t && (e.blockedOn = null, eo || (eo = !0, y.unstable_scheduleCallback(y.unstable_NormalPriority, _c)));
  }
  function Yn(e) {
    function t(l) {
      return Qn(l, e);
    }
    if (0 < Ir.length) {
      Qn(Ir[0], e);
      for (var n = 1; n < Ir.length; n++) {
        var r = Ir[n];
        r.blockedOn === e && (r.blockedOn = null);
      }
    }
    for (zt !== null && Qn(zt, e), Tt !== null && Qn(Tt, e), Rt !== null && Qn(Rt, e), Vn.forEach(t), Bn.forEach(t), n = 0; n < It.length; n++) r = It[n], r.blockedOn === e && (r.blockedOn = null);
    for (; 0 < It.length && (n = It[0], n.blockedOn === null); ) vu(n), n.blockedOn === null && It.shift();
  }
  var dn = Ne.ReactCurrentBatchConfig, Or = !0;
  function Nc(e, t, n, r) {
    var l = ee, o = dn.transition;
    dn.transition = null;
    try {
      ee = 1, to(e, t, n, r);
    } finally {
      ee = l, dn.transition = o;
    }
  }
  function Pc(e, t, n, r) {
    var l = ee, o = dn.transition;
    dn.transition = null;
    try {
      ee = 4, to(e, t, n, r);
    } finally {
      ee = l, dn.transition = o;
    }
  }
  function to(e, t, n, r) {
    if (Or) {
      var l = no(e, t, n, r);
      if (l === null) ko(e, t, r, Mr, n), hu(e, r);
      else if (Cc(l, e, t, n, r)) r.stopPropagation();
      else if (hu(e, r), t & 4 && -1 < xc.indexOf(e)) {
        for (; l !== null; ) {
          var o = or(l);
          if (o !== null && fu(o), o = no(e, t, n, r), o === null && ko(e, t, r, Mr, n), o === l) break;
          l = o;
        }
        l !== null && r.stopPropagation();
      } else ko(e, t, r, null, n);
    }
  }
  var Mr = null;
  function no(e, t, n, r) {
    if (Mr = null, e = Bl(r), e = qt(e), e !== null) if (t = Xt(e), t === null) e = null;
    else if (n = t.tag, n === 13) {
      if (e = tu(t), e !== null) return e;
      e = null;
    } else if (n === 3) {
      if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
      e = null;
    } else t !== e && (e = null);
    return Mr = e, null;
  }
  function gu(e) {
    switch (e) {
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "resize":
      case "seeked":
      case "submit":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 1;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "scroll":
      case "toggle":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 4;
      case "message":
        switch (mc()) {
          case Xl:
            return 1;
          case uu:
            return 4;
          case Pr:
          case hc:
            return 16;
          case su:
            return 536870912;
          default:
            return 16;
        }
      default:
        return 16;
    }
  }
  var jt = null, ro = null, Ar = null;
  function wu() {
    if (Ar) return Ar;
    var e, t = ro, n = t.length, r, l = "value" in jt ? jt.value : jt.textContent, o = l.length;
    for (e = 0; e < n && t[e] === l[e]; e++) ;
    var i = n - e;
    for (r = 1; r <= i && t[n - r] === l[o - r]; r++) ;
    return Ar = l.slice(e, 1 < r ? 1 - r : void 0);
  }
  function Dr(e) {
    var t = e.keyCode;
    return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
  }
  function Fr() {
    return !0;
  }
  function ku() {
    return !1;
  }
  function We(e) {
    function t(n, r, l, o, i) {
      this._reactName = n, this._targetInst = l, this.type = r, this.nativeEvent = o, this.target = i, this.currentTarget = null;
      for (var u in e) e.hasOwnProperty(u) && (n = e[u], this[u] = n ? n(o) : o[u]);
      return this.isDefaultPrevented = (o.defaultPrevented != null ? o.defaultPrevented : o.returnValue === !1) ? Fr : ku, this.isPropagationStopped = ku, this;
    }
    return L(t.prototype, { preventDefault: function() {
      this.defaultPrevented = !0;
      var n = this.nativeEvent;
      n && (n.preventDefault ? n.preventDefault() : typeof n.returnValue != "unknown" && (n.returnValue = !1), this.isDefaultPrevented = Fr);
    }, stopPropagation: function() {
      var n = this.nativeEvent;
      n && (n.stopPropagation ? n.stopPropagation() : typeof n.cancelBubble != "unknown" && (n.cancelBubble = !0), this.isPropagationStopped = Fr);
    }, persist: function() {
    }, isPersistent: Fr }), t;
  }
  var pn = { eventPhase: 0, bubbles: 0, cancelable: 0, timeStamp: function(e) {
    return e.timeStamp || Date.now();
  }, defaultPrevented: 0, isTrusted: 0 }, lo = We(pn), Gn = L({}, pn, { view: 0, detail: 0 }), Lc = We(Gn), oo, io, Xn, Ur = L({}, Gn, { screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, getModifierState: so, button: 0, buttons: 0, relatedTarget: function(e) {
    return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
  }, movementX: function(e) {
    return "movementX" in e ? e.movementX : (e !== Xn && (Xn && e.type === "mousemove" ? (oo = e.screenX - Xn.screenX, io = e.screenY - Xn.screenY) : io = oo = 0, Xn = e), oo);
  }, movementY: function(e) {
    return "movementY" in e ? e.movementY : io;
  } }), Su = We(Ur), zc = L({}, Ur, { dataTransfer: 0 }), Tc = We(zc), Rc = L({}, Gn, { relatedTarget: 0 }), uo = We(Rc), Ic = L({}, pn, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }), jc = We(Ic), Oc = L({}, pn, { clipboardData: function(e) {
    return "clipboardData" in e ? e.clipboardData : window.clipboardData;
  } }), Mc = We(Oc), Ac = L({}, pn, { data: 0 }), Eu = We(Ac), Dc = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, Fc = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, Uc = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
  function $c(e) {
    var t = this.nativeEvent;
    return t.getModifierState ? t.getModifierState(e) : (e = Uc[e]) ? !!t[e] : !1;
  }
  function so() {
    return $c;
  }
  var Hc = L({}, Gn, { key: function(e) {
    if (e.key) {
      var t = Dc[e.key] || e.key;
      if (t !== "Unidentified") return t;
    }
    return e.type === "keypress" ? (e = Dr(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Fc[e.keyCode] || "Unidentified" : "";
  }, code: 0, location: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, repeat: 0, locale: 0, getModifierState: so, charCode: function(e) {
    return e.type === "keypress" ? Dr(e) : 0;
  }, keyCode: function(e) {
    return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
  }, which: function(e) {
    return e.type === "keypress" ? Dr(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
  } }), Kc = We(Hc), Vc = L({}, Ur, { pointerId: 0, width: 0, height: 0, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: 0, isPrimary: 0 }), xu = We(Vc), Bc = L({}, Gn, { touches: 0, targetTouches: 0, changedTouches: 0, altKey: 0, metaKey: 0, ctrlKey: 0, shiftKey: 0, getModifierState: so }), Wc = We(Bc), Qc = L({}, pn, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }), Yc = We(Qc), Gc = L({}, Ur, {
    deltaX: function(e) {
      return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
    },
    deltaY: function(e) {
      return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), Xc = We(Gc), qc = [9, 13, 27, 32], ao = F && "CompositionEvent" in window, qn = null;
  F && "documentMode" in document && (qn = document.documentMode);
  var Zc = F && "TextEvent" in window && !qn, Cu = F && (!ao || qn && 8 < qn && 11 >= qn), _u = " ", Nu = !1;
  function Pu(e, t) {
    switch (e) {
      case "keyup":
        return qc.indexOf(t.keyCode) !== -1;
      case "keydown":
        return t.keyCode !== 229;
      case "keypress":
      case "mousedown":
      case "focusout":
        return !0;
      default:
        return !1;
    }
  }
  function Lu(e) {
    return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
  }
  var mn = !1;
  function Jc(e, t) {
    switch (e) {
      case "compositionend":
        return Lu(t);
      case "keypress":
        return t.which !== 32 ? null : (Nu = !0, _u);
      case "textInput":
        return e = t.data, e === _u && Nu ? null : e;
      default:
        return null;
    }
  }
  function bc(e, t) {
    if (mn) return e === "compositionend" || !ao && Pu(e, t) ? (e = wu(), Ar = ro = jt = null, mn = !1, e) : null;
    switch (e) {
      case "paste":
        return null;
      case "keypress":
        if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
          if (t.char && 1 < t.char.length) return t.char;
          if (t.which) return String.fromCharCode(t.which);
        }
        return null;
      case "compositionend":
        return Cu && t.locale !== "ko" ? null : t.data;
      default:
        return null;
    }
  }
  var ef = { color: !0, date: !0, datetime: !0, "datetime-local": !0, email: !0, month: !0, number: !0, password: !0, range: !0, search: !0, tel: !0, text: !0, time: !0, url: !0, week: !0 };
  function zu(e) {
    var t = e && e.nodeName && e.nodeName.toLowerCase();
    return t === "input" ? !!ef[e.type] : t === "textarea";
  }
  function Tu(e, t, n, r) {
    qi(r), t = Br(t, "onChange"), 0 < t.length && (n = new lo("onChange", "change", null, n, r), e.push({ event: n, listeners: t }));
  }
  var Zn = null, Jn = null;
  function tf(e) {
    Gu(e, 0);
  }
  function $r(e) {
    var t = wn(e);
    if (Fi(t)) return e;
  }
  function nf(e, t) {
    if (e === "change") return t;
  }
  var Ru = !1;
  if (F) {
    var co;
    if (F) {
      var fo = "oninput" in document;
      if (!fo) {
        var Iu = document.createElement("div");
        Iu.setAttribute("oninput", "return;"), fo = typeof Iu.oninput == "function";
      }
      co = fo;
    } else co = !1;
    Ru = co && (!document.documentMode || 9 < document.documentMode);
  }
  function ju() {
    Zn && (Zn.detachEvent("onpropertychange", Ou), Jn = Zn = null);
  }
  function Ou(e) {
    if (e.propertyName === "value" && $r(Jn)) {
      var t = [];
      Tu(t, Jn, e, Bl(e)), eu(tf, t);
    }
  }
  function rf(e, t, n) {
    e === "focusin" ? (ju(), Zn = t, Jn = n, Zn.attachEvent("onpropertychange", Ou)) : e === "focusout" && ju();
  }
  function lf(e) {
    if (e === "selectionchange" || e === "keyup" || e === "keydown") return $r(Jn);
  }
  function of(e, t) {
    if (e === "click") return $r(t);
  }
  function uf(e, t) {
    if (e === "input" || e === "change") return $r(t);
  }
  function sf(e, t) {
    return e === t && (e !== 0 || 1 / e === 1 / t) || e !== e && t !== t;
  }
  var it = typeof Object.is == "function" ? Object.is : sf;
  function bn(e, t) {
    if (it(e, t)) return !0;
    if (typeof e != "object" || e === null || typeof t != "object" || t === null) return !1;
    var n = Object.keys(e), r = Object.keys(t);
    if (n.length !== r.length) return !1;
    for (r = 0; r < n.length; r++) {
      var l = n[r];
      if (!D.call(t, l) || !it(e[l], t[l])) return !1;
    }
    return !0;
  }
  function Mu(e) {
    for (; e && e.firstChild; ) e = e.firstChild;
    return e;
  }
  function Au(e, t) {
    var n = Mu(e);
    e = 0;
    for (var r; n; ) {
      if (n.nodeType === 3) {
        if (r = e + n.textContent.length, e <= t && r >= t) return { node: n, offset: t - e };
        e = r;
      }
      e: {
        for (; n; ) {
          if (n.nextSibling) {
            n = n.nextSibling;
            break e;
          }
          n = n.parentNode;
        }
        n = void 0;
      }
      n = Mu(n);
    }
  }
  function Du(e, t) {
    return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Du(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
  }
  function Fu() {
    for (var e = window, t = xr(); t instanceof e.HTMLIFrameElement; ) {
      try {
        var n = typeof t.contentWindow.location.href == "string";
      } catch {
        n = !1;
      }
      if (n) e = t.contentWindow;
      else break;
      t = xr(e.document);
    }
    return t;
  }
  function po(e) {
    var t = e && e.nodeName && e.nodeName.toLowerCase();
    return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
  }
  function af(e) {
    var t = Fu(), n = e.focusedElem, r = e.selectionRange;
    if (t !== n && n && n.ownerDocument && Du(n.ownerDocument.documentElement, n)) {
      if (r !== null && po(n)) {
        if (t = r.start, e = r.end, e === void 0 && (e = t), "selectionStart" in n) n.selectionStart = t, n.selectionEnd = Math.min(e, n.value.length);
        else if (e = (t = n.ownerDocument || document) && t.defaultView || window, e.getSelection) {
          e = e.getSelection();
          var l = n.textContent.length, o = Math.min(r.start, l);
          r = r.end === void 0 ? o : Math.min(r.end, l), !e.extend && o > r && (l = r, r = o, o = l), l = Au(n, o);
          var i = Au(
            n,
            r
          );
          l && i && (e.rangeCount !== 1 || e.anchorNode !== l.node || e.anchorOffset !== l.offset || e.focusNode !== i.node || e.focusOffset !== i.offset) && (t = t.createRange(), t.setStart(l.node, l.offset), e.removeAllRanges(), o > r ? (e.addRange(t), e.extend(i.node, i.offset)) : (t.setEnd(i.node, i.offset), e.addRange(t)));
        }
      }
      for (t = [], e = n; e = e.parentNode; ) e.nodeType === 1 && t.push({ element: e, left: e.scrollLeft, top: e.scrollTop });
      for (typeof n.focus == "function" && n.focus(), n = 0; n < t.length; n++) e = t[n], e.element.scrollLeft = e.left, e.element.scrollTop = e.top;
    }
  }
  var cf = F && "documentMode" in document && 11 >= document.documentMode, hn = null, mo = null, er = null, ho = !1;
  function Uu(e, t, n) {
    var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
    ho || hn == null || hn !== xr(r) || (r = hn, "selectionStart" in r && po(r) ? r = { start: r.selectionStart, end: r.selectionEnd } : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = { anchorNode: r.anchorNode, anchorOffset: r.anchorOffset, focusNode: r.focusNode, focusOffset: r.focusOffset }), er && bn(er, r) || (er = r, r = Br(mo, "onSelect"), 0 < r.length && (t = new lo("onSelect", "select", null, t, n), e.push({ event: t, listeners: r }), t.target = hn)));
  }
  function Hr(e, t) {
    var n = {};
    return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
  }
  var vn = { animationend: Hr("Animation", "AnimationEnd"), animationiteration: Hr("Animation", "AnimationIteration"), animationstart: Hr("Animation", "AnimationStart"), transitionend: Hr("Transition", "TransitionEnd") }, vo = {}, $u = {};
  F && ($u = document.createElement("div").style, "AnimationEvent" in window || (delete vn.animationend.animation, delete vn.animationiteration.animation, delete vn.animationstart.animation), "TransitionEvent" in window || delete vn.transitionend.transition);
  function Kr(e) {
    if (vo[e]) return vo[e];
    if (!vn[e]) return e;
    var t = vn[e], n;
    for (n in t) if (t.hasOwnProperty(n) && n in $u) return vo[e] = t[n];
    return e;
  }
  var Hu = Kr("animationend"), Ku = Kr("animationiteration"), Vu = Kr("animationstart"), Bu = Kr("transitionend"), Wu = /* @__PURE__ */ new Map(), Qu = "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
  function Ot(e, t) {
    Wu.set(e, t), T(t, [e]);
  }
  for (var yo = 0; yo < Qu.length; yo++) {
    var go = Qu[yo], ff = go.toLowerCase(), df = go[0].toUpperCase() + go.slice(1);
    Ot(ff, "on" + df);
  }
  Ot(Hu, "onAnimationEnd"), Ot(Ku, "onAnimationIteration"), Ot(Vu, "onAnimationStart"), Ot("dblclick", "onDoubleClick"), Ot("focusin", "onFocus"), Ot("focusout", "onBlur"), Ot(Bu, "onTransitionEnd"), C("onMouseEnter", ["mouseout", "mouseover"]), C("onMouseLeave", ["mouseout", "mouseover"]), C("onPointerEnter", ["pointerout", "pointerover"]), C("onPointerLeave", ["pointerout", "pointerover"]), T("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), T("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), T("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]), T("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), T("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), T("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
  var tr = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), pf = new Set("cancel close invalid load scroll toggle".split(" ").concat(tr));
  function Yu(e, t, n) {
    var r = e.type || "unknown-event";
    e.currentTarget = n, cc(r, t, void 0, e), e.currentTarget = null;
  }
  function Gu(e, t) {
    t = (t & 4) !== 0;
    for (var n = 0; n < e.length; n++) {
      var r = e[n], l = r.event;
      r = r.listeners;
      e: {
        var o = void 0;
        if (t) for (var i = r.length - 1; 0 <= i; i--) {
          var u = r[i], s = u.instance, h = u.currentTarget;
          if (u = u.listener, s !== o && l.isPropagationStopped()) break e;
          Yu(l, u, h), o = s;
        }
        else for (i = 0; i < r.length; i++) {
          if (u = r[i], s = u.instance, h = u.currentTarget, u = u.listener, s !== o && l.isPropagationStopped()) break e;
          Yu(l, u, h), o = s;
        }
      }
    }
    if (Nr) throw e = Gl, Nr = !1, Gl = null, e;
  }
  function le(e, t) {
    var n = t[No];
    n === void 0 && (n = t[No] = /* @__PURE__ */ new Set());
    var r = e + "__bubble";
    n.has(r) || (Xu(t, e, 2, !1), n.add(r));
  }
  function wo(e, t, n) {
    var r = 0;
    t && (r |= 4), Xu(n, e, r, t);
  }
  var Vr = "_reactListening" + Math.random().toString(36).slice(2);
  function nr(e) {
    if (!e[Vr]) {
      e[Vr] = !0, N.forEach(function(n) {
        n !== "selectionchange" && (pf.has(n) || wo(n, !1, e), wo(n, !0, e));
      });
      var t = e.nodeType === 9 ? e : e.ownerDocument;
      t === null || t[Vr] || (t[Vr] = !0, wo("selectionchange", !1, t));
    }
  }
  function Xu(e, t, n, r) {
    switch (gu(t)) {
      case 1:
        var l = Nc;
        break;
      case 4:
        l = Pc;
        break;
      default:
        l = to;
    }
    n = l.bind(null, t, n, e), l = void 0, !Yl || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (l = !0), r ? l !== void 0 ? e.addEventListener(t, n, { capture: !0, passive: l }) : e.addEventListener(t, n, !0) : l !== void 0 ? e.addEventListener(t, n, { passive: l }) : e.addEventListener(t, n, !1);
  }
  function ko(e, t, n, r, l) {
    var o = r;
    if ((t & 1) === 0 && (t & 2) === 0 && r !== null) e: for (; ; ) {
      if (r === null) return;
      var i = r.tag;
      if (i === 3 || i === 4) {
        var u = r.stateNode.containerInfo;
        if (u === l || u.nodeType === 8 && u.parentNode === l) break;
        if (i === 4) for (i = r.return; i !== null; ) {
          var s = i.tag;
          if ((s === 3 || s === 4) && (s = i.stateNode.containerInfo, s === l || s.nodeType === 8 && s.parentNode === l)) return;
          i = i.return;
        }
        for (; u !== null; ) {
          if (i = qt(u), i === null) return;
          if (s = i.tag, s === 5 || s === 6) {
            r = o = i;
            continue e;
          }
          u = u.parentNode;
        }
      }
      r = r.return;
    }
    eu(function() {
      var h = o, w = Bl(n), k = [];
      e: {
        var v = Wu.get(e);
        if (v !== void 0) {
          var _ = lo, z = e;
          switch (e) {
            case "keypress":
              if (Dr(n) === 0) break e;
            case "keydown":
            case "keyup":
              _ = Kc;
              break;
            case "focusin":
              z = "focus", _ = uo;
              break;
            case "focusout":
              z = "blur", _ = uo;
              break;
            case "beforeblur":
            case "afterblur":
              _ = uo;
              break;
            case "click":
              if (n.button === 2) break e;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              _ = Su;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              _ = Tc;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              _ = Wc;
              break;
            case Hu:
            case Ku:
            case Vu:
              _ = jc;
              break;
            case Bu:
              _ = Yc;
              break;
            case "scroll":
              _ = Lc;
              break;
            case "wheel":
              _ = Xc;
              break;
            case "copy":
            case "cut":
            case "paste":
              _ = Mc;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              _ = xu;
          }
          var R = (t & 4) !== 0, pe = !R && e === "scroll", p = R ? v !== null ? v + "Capture" : null : v;
          R = [];
          for (var c = h, m; c !== null; ) {
            m = c;
            var S = m.stateNode;
            if (m.tag === 5 && S !== null && (m = S, p !== null && (S = Fn(c, p), S != null && R.push(rr(c, S, m)))), pe) break;
            c = c.return;
          }
          0 < R.length && (v = new _(v, z, null, n, w), k.push({ event: v, listeners: R }));
        }
      }
      if ((t & 7) === 0) {
        e: {
          if (v = e === "mouseover" || e === "pointerover", _ = e === "mouseout" || e === "pointerout", v && n !== Vl && (z = n.relatedTarget || n.fromElement) && (qt(z) || z[kt])) break e;
          if ((_ || v) && (v = w.window === w ? w : (v = w.ownerDocument) ? v.defaultView || v.parentWindow : window, _ ? (z = n.relatedTarget || n.toElement, _ = h, z = z ? qt(z) : null, z !== null && (pe = Xt(z), z !== pe || z.tag !== 5 && z.tag !== 6) && (z = null)) : (_ = null, z = h), _ !== z)) {
            if (R = Su, S = "onMouseLeave", p = "onMouseEnter", c = "mouse", (e === "pointerout" || e === "pointerover") && (R = xu, S = "onPointerLeave", p = "onPointerEnter", c = "pointer"), pe = _ == null ? v : wn(_), m = z == null ? v : wn(z), v = new R(S, c + "leave", _, n, w), v.target = pe, v.relatedTarget = m, S = null, qt(w) === h && (R = new R(p, c + "enter", z, n, w), R.target = m, R.relatedTarget = pe, S = R), pe = S, _ && z) t: {
              for (R = _, p = z, c = 0, m = R; m; m = yn(m)) c++;
              for (m = 0, S = p; S; S = yn(S)) m++;
              for (; 0 < c - m; ) R = yn(R), c--;
              for (; 0 < m - c; ) p = yn(p), m--;
              for (; c--; ) {
                if (R === p || p !== null && R === p.alternate) break t;
                R = yn(R), p = yn(p);
              }
              R = null;
            }
            else R = null;
            _ !== null && qu(k, v, _, R, !1), z !== null && pe !== null && qu(k, pe, z, R, !0);
          }
        }
        e: {
          if (v = h ? wn(h) : window, _ = v.nodeName && v.nodeName.toLowerCase(), _ === "select" || _ === "input" && v.type === "file") var I = nf;
          else if (zu(v)) if (Ru) I = uf;
          else {
            I = lf;
            var M = rf;
          }
          else (_ = v.nodeName) && _.toLowerCase() === "input" && (v.type === "checkbox" || v.type === "radio") && (I = of);
          if (I && (I = I(e, h))) {
            Tu(k, I, n, w);
            break e;
          }
          M && M(e, v, h), e === "focusout" && (M = v._wrapperState) && M.controlled && v.type === "number" && Fl(v, "number", v.value);
        }
        switch (M = h ? wn(h) : window, e) {
          case "focusin":
            (zu(M) || M.contentEditable === "true") && (hn = M, mo = h, er = null);
            break;
          case "focusout":
            er = mo = hn = null;
            break;
          case "mousedown":
            ho = !0;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            ho = !1, Uu(k, n, w);
            break;
          case "selectionchange":
            if (cf) break;
          case "keydown":
          case "keyup":
            Uu(k, n, w);
        }
        var A;
        if (ao) e: {
          switch (e) {
            case "compositionstart":
              var $ = "onCompositionStart";
              break e;
            case "compositionend":
              $ = "onCompositionEnd";
              break e;
            case "compositionupdate":
              $ = "onCompositionUpdate";
              break e;
          }
          $ = void 0;
        }
        else mn ? Pu(e, n) && ($ = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && ($ = "onCompositionStart");
        $ && (Cu && n.locale !== "ko" && (mn || $ !== "onCompositionStart" ? $ === "onCompositionEnd" && mn && (A = wu()) : (jt = w, ro = "value" in jt ? jt.value : jt.textContent, mn = !0)), M = Br(h, $), 0 < M.length && ($ = new Eu($, e, null, n, w), k.push({ event: $, listeners: M }), A ? $.data = A : (A = Lu(n), A !== null && ($.data = A)))), (A = Zc ? Jc(e, n) : bc(e, n)) && (h = Br(h, "onBeforeInput"), 0 < h.length && (w = new Eu("onBeforeInput", "beforeinput", null, n, w), k.push({ event: w, listeners: h }), w.data = A));
      }
      Gu(k, t);
    });
  }
  function rr(e, t, n) {
    return { instance: e, listener: t, currentTarget: n };
  }
  function Br(e, t) {
    for (var n = t + "Capture", r = []; e !== null; ) {
      var l = e, o = l.stateNode;
      l.tag === 5 && o !== null && (l = o, o = Fn(e, n), o != null && r.unshift(rr(e, o, l)), o = Fn(e, t), o != null && r.push(rr(e, o, l))), e = e.return;
    }
    return r;
  }
  function yn(e) {
    if (e === null) return null;
    do
      e = e.return;
    while (e && e.tag !== 5);
    return e || null;
  }
  function qu(e, t, n, r, l) {
    for (var o = t._reactName, i = []; n !== null && n !== r; ) {
      var u = n, s = u.alternate, h = u.stateNode;
      if (s !== null && s === r) break;
      u.tag === 5 && h !== null && (u = h, l ? (s = Fn(n, o), s != null && i.unshift(rr(n, s, u))) : l || (s = Fn(n, o), s != null && i.push(rr(n, s, u)))), n = n.return;
    }
    i.length !== 0 && e.push({ event: t, listeners: i });
  }
  var mf = /\r\n?/g, hf = /\u0000|\uFFFD/g;
  function Zu(e) {
    return (typeof e == "string" ? e : "" + e).replace(mf, `
`).replace(hf, "");
  }
  function Wr(e, t, n) {
    if (t = Zu(t), Zu(e) !== t && n) throw Error(f(425));
  }
  function Qr() {
  }
  var So = null, Eo = null;
  function xo(e, t) {
    return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
  }
  var Co = typeof setTimeout == "function" ? setTimeout : void 0, vf = typeof clearTimeout == "function" ? clearTimeout : void 0, Ju = typeof Promise == "function" ? Promise : void 0, yf = typeof queueMicrotask == "function" ? queueMicrotask : typeof Ju < "u" ? function(e) {
    return Ju.resolve(null).then(e).catch(gf);
  } : Co;
  function gf(e) {
    setTimeout(function() {
      throw e;
    });
  }
  function _o(e, t) {
    var n = t, r = 0;
    do {
      var l = n.nextSibling;
      if (e.removeChild(n), l && l.nodeType === 8) if (n = l.data, n === "/$") {
        if (r === 0) {
          e.removeChild(l), Yn(t);
          return;
        }
        r--;
      } else n !== "$" && n !== "$?" && n !== "$!" || r++;
      n = l;
    } while (n);
    Yn(t);
  }
  function Mt(e) {
    for (; e != null; e = e.nextSibling) {
      var t = e.nodeType;
      if (t === 1 || t === 3) break;
      if (t === 8) {
        if (t = e.data, t === "$" || t === "$!" || t === "$?") break;
        if (t === "/$") return null;
      }
    }
    return e;
  }
  function bu(e) {
    e = e.previousSibling;
    for (var t = 0; e; ) {
      if (e.nodeType === 8) {
        var n = e.data;
        if (n === "$" || n === "$!" || n === "$?") {
          if (t === 0) return e;
          t--;
        } else n === "/$" && t++;
      }
      e = e.previousSibling;
    }
    return null;
  }
  var gn = Math.random().toString(36).slice(2), ht = "__reactFiber$" + gn, lr = "__reactProps$" + gn, kt = "__reactContainer$" + gn, No = "__reactEvents$" + gn, wf = "__reactListeners$" + gn, kf = "__reactHandles$" + gn;
  function qt(e) {
    var t = e[ht];
    if (t) return t;
    for (var n = e.parentNode; n; ) {
      if (t = n[kt] || n[ht]) {
        if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = bu(e); e !== null; ) {
          if (n = e[ht]) return n;
          e = bu(e);
        }
        return t;
      }
      e = n, n = e.parentNode;
    }
    return null;
  }
  function or(e) {
    return e = e[ht] || e[kt], !e || e.tag !== 5 && e.tag !== 6 && e.tag !== 13 && e.tag !== 3 ? null : e;
  }
  function wn(e) {
    if (e.tag === 5 || e.tag === 6) return e.stateNode;
    throw Error(f(33));
  }
  function Yr(e) {
    return e[lr] || null;
  }
  var Po = [], kn = -1;
  function At(e) {
    return { current: e };
  }
  function oe(e) {
    0 > kn || (e.current = Po[kn], Po[kn] = null, kn--);
  }
  function re(e, t) {
    kn++, Po[kn] = e.current, e.current = t;
  }
  var Dt = {}, Pe = At(Dt), Ae = At(!1), Zt = Dt;
  function Sn(e, t) {
    var n = e.type.contextTypes;
    if (!n) return Dt;
    var r = e.stateNode;
    if (r && r.__reactInternalMemoizedUnmaskedChildContext === t) return r.__reactInternalMemoizedMaskedChildContext;
    var l = {}, o;
    for (o in n) l[o] = t[o];
    return r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = t, e.__reactInternalMemoizedMaskedChildContext = l), l;
  }
  function De(e) {
    return e = e.childContextTypes, e != null;
  }
  function Gr() {
    oe(Ae), oe(Pe);
  }
  function es(e, t, n) {
    if (Pe.current !== Dt) throw Error(f(168));
    re(Pe, t), re(Ae, n);
  }
  function ts(e, t, n) {
    var r = e.stateNode;
    if (t = t.childContextTypes, typeof r.getChildContext != "function") return n;
    r = r.getChildContext();
    for (var l in r) if (!(l in t)) throw Error(f(108, ne(e) || "Unknown", l));
    return L({}, n, r);
  }
  function Xr(e) {
    return e = (e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext || Dt, Zt = Pe.current, re(Pe, e), re(Ae, Ae.current), !0;
  }
  function ns(e, t, n) {
    var r = e.stateNode;
    if (!r) throw Error(f(169));
    n ? (e = ts(e, t, Zt), r.__reactInternalMemoizedMergedChildContext = e, oe(Ae), oe(Pe), re(Pe, e)) : oe(Ae), re(Ae, n);
  }
  var St = null, qr = !1, Lo = !1;
  function rs(e) {
    St === null ? St = [e] : St.push(e);
  }
  function Sf(e) {
    qr = !0, rs(e);
  }
  function Ft() {
    if (!Lo && St !== null) {
      Lo = !0;
      var e = 0, t = ee;
      try {
        var n = St;
        for (ee = 1; e < n.length; e++) {
          var r = n[e];
          do
            r = r(!0);
          while (r !== null);
        }
        St = null, qr = !1;
      } catch (l) {
        throw St !== null && (St = St.slice(e + 1)), ou(Xl, Ft), l;
      } finally {
        ee = t, Lo = !1;
      }
    }
    return null;
  }
  var En = [], xn = 0, Zr = null, Jr = 0, Ze = [], Je = 0, Jt = null, Et = 1, xt = "";
  function bt(e, t) {
    En[xn++] = Jr, En[xn++] = Zr, Zr = e, Jr = t;
  }
  function ls(e, t, n) {
    Ze[Je++] = Et, Ze[Je++] = xt, Ze[Je++] = Jt, Jt = e;
    var r = Et;
    e = xt;
    var l = 32 - ot(r) - 1;
    r &= ~(1 << l), n += 1;
    var o = 32 - ot(t) + l;
    if (30 < o) {
      var i = l - l % 5;
      o = (r & (1 << i) - 1).toString(32), r >>= i, l -= i, Et = 1 << 32 - ot(t) + l | n << l | r, xt = o + e;
    } else Et = 1 << o | n << l | r, xt = e;
  }
  function zo(e) {
    e.return !== null && (bt(e, 1), ls(e, 1, 0));
  }
  function To(e) {
    for (; e === Zr; ) Zr = En[--xn], En[xn] = null, Jr = En[--xn], En[xn] = null;
    for (; e === Jt; ) Jt = Ze[--Je], Ze[Je] = null, xt = Ze[--Je], Ze[Je] = null, Et = Ze[--Je], Ze[Je] = null;
  }
  var Qe = null, Ye = null, ue = !1, ut = null;
  function os(e, t) {
    var n = nt(5, null, null, 0);
    n.elementType = "DELETED", n.stateNode = t, n.return = e, t = e.deletions, t === null ? (e.deletions = [n], e.flags |= 16) : t.push(n);
  }
  function is(e, t) {
    switch (e.tag) {
      case 5:
        var n = e.type;
        return t = t.nodeType !== 1 || n.toLowerCase() !== t.nodeName.toLowerCase() ? null : t, t !== null ? (e.stateNode = t, Qe = e, Ye = Mt(t.firstChild), !0) : !1;
      case 6:
        return t = e.pendingProps === "" || t.nodeType !== 3 ? null : t, t !== null ? (e.stateNode = t, Qe = e, Ye = null, !0) : !1;
      case 13:
        return t = t.nodeType !== 8 ? null : t, t !== null ? (n = Jt !== null ? { id: Et, overflow: xt } : null, e.memoizedState = { dehydrated: t, treeContext: n, retryLane: 1073741824 }, n = nt(18, null, null, 0), n.stateNode = t, n.return = e, e.child = n, Qe = e, Ye = null, !0) : !1;
      default:
        return !1;
    }
  }
  function Ro(e) {
    return (e.mode & 1) !== 0 && (e.flags & 128) === 0;
  }
  function Io(e) {
    if (ue) {
      var t = Ye;
      if (t) {
        var n = t;
        if (!is(e, t)) {
          if (Ro(e)) throw Error(f(418));
          t = Mt(n.nextSibling);
          var r = Qe;
          t && is(e, t) ? os(r, n) : (e.flags = e.flags & -4097 | 2, ue = !1, Qe = e);
        }
      } else {
        if (Ro(e)) throw Error(f(418));
        e.flags = e.flags & -4097 | 2, ue = !1, Qe = e;
      }
    }
  }
  function us(e) {
    for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13; ) e = e.return;
    Qe = e;
  }
  function br(e) {
    if (e !== Qe) return !1;
    if (!ue) return us(e), ue = !0, !1;
    var t;
    if ((t = e.tag !== 3) && !(t = e.tag !== 5) && (t = e.type, t = t !== "head" && t !== "body" && !xo(e.type, e.memoizedProps)), t && (t = Ye)) {
      if (Ro(e)) throw ss(), Error(f(418));
      for (; t; ) os(e, t), t = Mt(t.nextSibling);
    }
    if (us(e), e.tag === 13) {
      if (e = e.memoizedState, e = e !== null ? e.dehydrated : null, !e) throw Error(f(317));
      e: {
        for (e = e.nextSibling, t = 0; e; ) {
          if (e.nodeType === 8) {
            var n = e.data;
            if (n === "/$") {
              if (t === 0) {
                Ye = Mt(e.nextSibling);
                break e;
              }
              t--;
            } else n !== "$" && n !== "$!" && n !== "$?" || t++;
          }
          e = e.nextSibling;
        }
        Ye = null;
      }
    } else Ye = Qe ? Mt(e.stateNode.nextSibling) : null;
    return !0;
  }
  function ss() {
    for (var e = Ye; e; ) e = Mt(e.nextSibling);
  }
  function Cn() {
    Ye = Qe = null, ue = !1;
  }
  function jo(e) {
    ut === null ? ut = [e] : ut.push(e);
  }
  var Ef = Ne.ReactCurrentBatchConfig;
  function ir(e, t, n) {
    if (e = n.ref, e !== null && typeof e != "function" && typeof e != "object") {
      if (n._owner) {
        if (n = n._owner, n) {
          if (n.tag !== 1) throw Error(f(309));
          var r = n.stateNode;
        }
        if (!r) throw Error(f(147, e));
        var l = r, o = "" + e;
        return t !== null && t.ref !== null && typeof t.ref == "function" && t.ref._stringRef === o ? t.ref : (t = function(i) {
          var u = l.refs;
          i === null ? delete u[o] : u[o] = i;
        }, t._stringRef = o, t);
      }
      if (typeof e != "string") throw Error(f(284));
      if (!n._owner) throw Error(f(290, e));
    }
    return e;
  }
  function el(e, t) {
    throw e = Object.prototype.toString.call(t), Error(f(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e));
  }
  function as(e) {
    var t = e._init;
    return t(e._payload);
  }
  function cs(e) {
    function t(p, c) {
      if (e) {
        var m = p.deletions;
        m === null ? (p.deletions = [c], p.flags |= 16) : m.push(c);
      }
    }
    function n(p, c) {
      if (!e) return null;
      for (; c !== null; ) t(p, c), c = c.sibling;
      return null;
    }
    function r(p, c) {
      for (p = /* @__PURE__ */ new Map(); c !== null; ) c.key !== null ? p.set(c.key, c) : p.set(c.index, c), c = c.sibling;
      return p;
    }
    function l(p, c) {
      return p = Qt(p, c), p.index = 0, p.sibling = null, p;
    }
    function o(p, c, m) {
      return p.index = m, e ? (m = p.alternate, m !== null ? (m = m.index, m < c ? (p.flags |= 2, c) : m) : (p.flags |= 2, c)) : (p.flags |= 1048576, c);
    }
    function i(p) {
      return e && p.alternate === null && (p.flags |= 2), p;
    }
    function u(p, c, m, S) {
      return c === null || c.tag !== 6 ? (c = Ci(m, p.mode, S), c.return = p, c) : (c = l(c, m), c.return = p, c);
    }
    function s(p, c, m, S) {
      var I = m.type;
      return I === Oe ? w(p, c, m.props.children, S, m.key) : c !== null && (c.elementType === I || typeof I == "object" && I !== null && I.$$typeof === Me && as(I) === c.type) ? (S = l(c, m.props), S.ref = ir(p, c, m), S.return = p, S) : (S = Cl(m.type, m.key, m.props, null, p.mode, S), S.ref = ir(p, c, m), S.return = p, S);
    }
    function h(p, c, m, S) {
      return c === null || c.tag !== 4 || c.stateNode.containerInfo !== m.containerInfo || c.stateNode.implementation !== m.implementation ? (c = _i(m, p.mode, S), c.return = p, c) : (c = l(c, m.children || []), c.return = p, c);
    }
    function w(p, c, m, S, I) {
      return c === null || c.tag !== 7 ? (c = sn(m, p.mode, S, I), c.return = p, c) : (c = l(c, m), c.return = p, c);
    }
    function k(p, c, m) {
      if (typeof c == "string" && c !== "" || typeof c == "number") return c = Ci("" + c, p.mode, m), c.return = p, c;
      if (typeof c == "object" && c !== null) {
        switch (c.$$typeof) {
          case rt:
            return m = Cl(c.type, c.key, c.props, null, p.mode, m), m.ref = ir(p, null, c), m.return = p, m;
          case Re:
            return c = _i(c, p.mode, m), c.return = p, c;
          case Me:
            var S = c._init;
            return k(p, S(c._payload), m);
        }
        if (Mn(c) || U(c)) return c = sn(c, p.mode, m, null), c.return = p, c;
        el(p, c);
      }
      return null;
    }
    function v(p, c, m, S) {
      var I = c !== null ? c.key : null;
      if (typeof m == "string" && m !== "" || typeof m == "number") return I !== null ? null : u(p, c, "" + m, S);
      if (typeof m == "object" && m !== null) {
        switch (m.$$typeof) {
          case rt:
            return m.key === I ? s(p, c, m, S) : null;
          case Re:
            return m.key === I ? h(p, c, m, S) : null;
          case Me:
            return I = m._init, v(
              p,
              c,
              I(m._payload),
              S
            );
        }
        if (Mn(m) || U(m)) return I !== null ? null : w(p, c, m, S, null);
        el(p, m);
      }
      return null;
    }
    function _(p, c, m, S, I) {
      if (typeof S == "string" && S !== "" || typeof S == "number") return p = p.get(m) || null, u(c, p, "" + S, I);
      if (typeof S == "object" && S !== null) {
        switch (S.$$typeof) {
          case rt:
            return p = p.get(S.key === null ? m : S.key) || null, s(c, p, S, I);
          case Re:
            return p = p.get(S.key === null ? m : S.key) || null, h(c, p, S, I);
          case Me:
            var M = S._init;
            return _(p, c, m, M(S._payload), I);
        }
        if (Mn(S) || U(S)) return p = p.get(m) || null, w(c, p, S, I, null);
        el(c, S);
      }
      return null;
    }
    function z(p, c, m, S) {
      for (var I = null, M = null, A = c, $ = c = 0, we = null; A !== null && $ < m.length; $++) {
        A.index > $ ? (we = A, A = null) : we = A.sibling;
        var Z = v(p, A, m[$], S);
        if (Z === null) {
          A === null && (A = we);
          break;
        }
        e && A && Z.alternate === null && t(p, A), c = o(Z, c, $), M === null ? I = Z : M.sibling = Z, M = Z, A = we;
      }
      if ($ === m.length) return n(p, A), ue && bt(p, $), I;
      if (A === null) {
        for (; $ < m.length; $++) A = k(p, m[$], S), A !== null && (c = o(A, c, $), M === null ? I = A : M.sibling = A, M = A);
        return ue && bt(p, $), I;
      }
      for (A = r(p, A); $ < m.length; $++) we = _(A, p, $, m[$], S), we !== null && (e && we.alternate !== null && A.delete(we.key === null ? $ : we.key), c = o(we, c, $), M === null ? I = we : M.sibling = we, M = we);
      return e && A.forEach(function(Yt) {
        return t(p, Yt);
      }), ue && bt(p, $), I;
    }
    function R(p, c, m, S) {
      var I = U(m);
      if (typeof I != "function") throw Error(f(150));
      if (m = I.call(m), m == null) throw Error(f(151));
      for (var M = I = null, A = c, $ = c = 0, we = null, Z = m.next(); A !== null && !Z.done; $++, Z = m.next()) {
        A.index > $ ? (we = A, A = null) : we = A.sibling;
        var Yt = v(p, A, Z.value, S);
        if (Yt === null) {
          A === null && (A = we);
          break;
        }
        e && A && Yt.alternate === null && t(p, A), c = o(Yt, c, $), M === null ? I = Yt : M.sibling = Yt, M = Yt, A = we;
      }
      if (Z.done) return n(
        p,
        A
      ), ue && bt(p, $), I;
      if (A === null) {
        for (; !Z.done; $++, Z = m.next()) Z = k(p, Z.value, S), Z !== null && (c = o(Z, c, $), M === null ? I = Z : M.sibling = Z, M = Z);
        return ue && bt(p, $), I;
      }
      for (A = r(p, A); !Z.done; $++, Z = m.next()) Z = _(A, p, $, Z.value, S), Z !== null && (e && Z.alternate !== null && A.delete(Z.key === null ? $ : Z.key), c = o(Z, c, $), M === null ? I = Z : M.sibling = Z, M = Z);
      return e && A.forEach(function(td) {
        return t(p, td);
      }), ue && bt(p, $), I;
    }
    function pe(p, c, m, S) {
      if (typeof m == "object" && m !== null && m.type === Oe && m.key === null && (m = m.props.children), typeof m == "object" && m !== null) {
        switch (m.$$typeof) {
          case rt:
            e: {
              for (var I = m.key, M = c; M !== null; ) {
                if (M.key === I) {
                  if (I = m.type, I === Oe) {
                    if (M.tag === 7) {
                      n(p, M.sibling), c = l(M, m.props.children), c.return = p, p = c;
                      break e;
                    }
                  } else if (M.elementType === I || typeof I == "object" && I !== null && I.$$typeof === Me && as(I) === M.type) {
                    n(p, M.sibling), c = l(M, m.props), c.ref = ir(p, M, m), c.return = p, p = c;
                    break e;
                  }
                  n(p, M);
                  break;
                } else t(p, M);
                M = M.sibling;
              }
              m.type === Oe ? (c = sn(m.props.children, p.mode, S, m.key), c.return = p, p = c) : (S = Cl(m.type, m.key, m.props, null, p.mode, S), S.ref = ir(p, c, m), S.return = p, p = S);
            }
            return i(p);
          case Re:
            e: {
              for (M = m.key; c !== null; ) {
                if (c.key === M) if (c.tag === 4 && c.stateNode.containerInfo === m.containerInfo && c.stateNode.implementation === m.implementation) {
                  n(p, c.sibling), c = l(c, m.children || []), c.return = p, p = c;
                  break e;
                } else {
                  n(p, c);
                  break;
                }
                else t(p, c);
                c = c.sibling;
              }
              c = _i(m, p.mode, S), c.return = p, p = c;
            }
            return i(p);
          case Me:
            return M = m._init, pe(p, c, M(m._payload), S);
        }
        if (Mn(m)) return z(p, c, m, S);
        if (U(m)) return R(p, c, m, S);
        el(p, m);
      }
      return typeof m == "string" && m !== "" || typeof m == "number" ? (m = "" + m, c !== null && c.tag === 6 ? (n(p, c.sibling), c = l(c, m), c.return = p, p = c) : (n(p, c), c = Ci(m, p.mode, S), c.return = p, p = c), i(p)) : n(p, c);
    }
    return pe;
  }
  var _n = cs(!0), fs = cs(!1), tl = At(null), nl = null, Nn = null, Oo = null;
  function Mo() {
    Oo = Nn = nl = null;
  }
  function Ao(e) {
    var t = tl.current;
    oe(tl), e._currentValue = t;
  }
  function Do(e, t, n) {
    for (; e !== null; ) {
      var r = e.alternate;
      if ((e.childLanes & t) !== t ? (e.childLanes |= t, r !== null && (r.childLanes |= t)) : r !== null && (r.childLanes & t) !== t && (r.childLanes |= t), e === n) break;
      e = e.return;
    }
  }
  function Pn(e, t) {
    nl = e, Oo = Nn = null, e = e.dependencies, e !== null && e.firstContext !== null && ((e.lanes & t) !== 0 && (Fe = !0), e.firstContext = null);
  }
  function be(e) {
    var t = e._currentValue;
    if (Oo !== e) if (e = { context: e, memoizedValue: t, next: null }, Nn === null) {
      if (nl === null) throw Error(f(308));
      Nn = e, nl.dependencies = { lanes: 0, firstContext: e };
    } else Nn = Nn.next = e;
    return t;
  }
  var en = null;
  function Fo(e) {
    en === null ? en = [e] : en.push(e);
  }
  function ds(e, t, n, r) {
    var l = t.interleaved;
    return l === null ? (n.next = n, Fo(t)) : (n.next = l.next, l.next = n), t.interleaved = n, Ct(e, r);
  }
  function Ct(e, t) {
    e.lanes |= t;
    var n = e.alternate;
    for (n !== null && (n.lanes |= t), n = e, e = e.return; e !== null; ) e.childLanes |= t, n = e.alternate, n !== null && (n.childLanes |= t), n = e, e = e.return;
    return n.tag === 3 ? n.stateNode : null;
  }
  var Ut = !1;
  function Uo(e) {
    e.updateQueue = { baseState: e.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null, interleaved: null, lanes: 0 }, effects: null };
  }
  function ps(e, t) {
    e = e.updateQueue, t.updateQueue === e && (t.updateQueue = { baseState: e.baseState, firstBaseUpdate: e.firstBaseUpdate, lastBaseUpdate: e.lastBaseUpdate, shared: e.shared, effects: e.effects });
  }
  function _t(e, t) {
    return { eventTime: e, lane: t, tag: 0, payload: null, callback: null, next: null };
  }
  function $t(e, t, n) {
    var r = e.updateQueue;
    if (r === null) return null;
    if (r = r.shared, (G & 2) !== 0) {
      var l = r.pending;
      return l === null ? t.next = t : (t.next = l.next, l.next = t), r.pending = t, Ct(e, n);
    }
    return l = r.interleaved, l === null ? (t.next = t, Fo(r)) : (t.next = l.next, l.next = t), r.interleaved = t, Ct(e, n);
  }
  function rl(e, t, n) {
    if (t = t.updateQueue, t !== null && (t = t.shared, (n & 4194240) !== 0)) {
      var r = t.lanes;
      r &= e.pendingLanes, n |= r, t.lanes = n, Jl(e, n);
    }
  }
  function ms(e, t) {
    var n = e.updateQueue, r = e.alternate;
    if (r !== null && (r = r.updateQueue, n === r)) {
      var l = null, o = null;
      if (n = n.firstBaseUpdate, n !== null) {
        do {
          var i = { eventTime: n.eventTime, lane: n.lane, tag: n.tag, payload: n.payload, callback: n.callback, next: null };
          o === null ? l = o = i : o = o.next = i, n = n.next;
        } while (n !== null);
        o === null ? l = o = t : o = o.next = t;
      } else l = o = t;
      n = { baseState: r.baseState, firstBaseUpdate: l, lastBaseUpdate: o, shared: r.shared, effects: r.effects }, e.updateQueue = n;
      return;
    }
    e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
  }
  function ll(e, t, n, r) {
    var l = e.updateQueue;
    Ut = !1;
    var o = l.firstBaseUpdate, i = l.lastBaseUpdate, u = l.shared.pending;
    if (u !== null) {
      l.shared.pending = null;
      var s = u, h = s.next;
      s.next = null, i === null ? o = h : i.next = h, i = s;
      var w = e.alternate;
      w !== null && (w = w.updateQueue, u = w.lastBaseUpdate, u !== i && (u === null ? w.firstBaseUpdate = h : u.next = h, w.lastBaseUpdate = s));
    }
    if (o !== null) {
      var k = l.baseState;
      i = 0, w = h = s = null, u = o;
      do {
        var v = u.lane, _ = u.eventTime;
        if ((r & v) === v) {
          w !== null && (w = w.next = {
            eventTime: _,
            lane: 0,
            tag: u.tag,
            payload: u.payload,
            callback: u.callback,
            next: null
          });
          e: {
            var z = e, R = u;
            switch (v = t, _ = n, R.tag) {
              case 1:
                if (z = R.payload, typeof z == "function") {
                  k = z.call(_, k, v);
                  break e;
                }
                k = z;
                break e;
              case 3:
                z.flags = z.flags & -65537 | 128;
              case 0:
                if (z = R.payload, v = typeof z == "function" ? z.call(_, k, v) : z, v == null) break e;
                k = L({}, k, v);
                break e;
              case 2:
                Ut = !0;
            }
          }
          u.callback !== null && u.lane !== 0 && (e.flags |= 64, v = l.effects, v === null ? l.effects = [u] : v.push(u));
        } else _ = { eventTime: _, lane: v, tag: u.tag, payload: u.payload, callback: u.callback, next: null }, w === null ? (h = w = _, s = k) : w = w.next = _, i |= v;
        if (u = u.next, u === null) {
          if (u = l.shared.pending, u === null) break;
          v = u, u = v.next, v.next = null, l.lastBaseUpdate = v, l.shared.pending = null;
        }
      } while (!0);
      if (w === null && (s = k), l.baseState = s, l.firstBaseUpdate = h, l.lastBaseUpdate = w, t = l.shared.interleaved, t !== null) {
        l = t;
        do
          i |= l.lane, l = l.next;
        while (l !== t);
      } else o === null && (l.shared.lanes = 0);
      rn |= i, e.lanes = i, e.memoizedState = k;
    }
  }
  function hs(e, t, n) {
    if (e = t.effects, t.effects = null, e !== null) for (t = 0; t < e.length; t++) {
      var r = e[t], l = r.callback;
      if (l !== null) {
        if (r.callback = null, r = n, typeof l != "function") throw Error(f(191, l));
        l.call(r);
      }
    }
  }
  var ur = {}, vt = At(ur), sr = At(ur), ar = At(ur);
  function tn(e) {
    if (e === ur) throw Error(f(174));
    return e;
  }
  function $o(e, t) {
    switch (re(ar, t), re(sr, e), re(vt, ur), e = t.nodeType, e) {
      case 9:
      case 11:
        t = (t = t.documentElement) ? t.namespaceURI : $l(null, "");
        break;
      default:
        e = e === 8 ? t.parentNode : t, t = e.namespaceURI || null, e = e.tagName, t = $l(t, e);
    }
    oe(vt), re(vt, t);
  }
  function Ln() {
    oe(vt), oe(sr), oe(ar);
  }
  function vs(e) {
    tn(ar.current);
    var t = tn(vt.current), n = $l(t, e.type);
    t !== n && (re(sr, e), re(vt, n));
  }
  function Ho(e) {
    sr.current === e && (oe(vt), oe(sr));
  }
  var se = At(0);
  function ol(e) {
    for (var t = e; t !== null; ) {
      if (t.tag === 13) {
        var n = t.memoizedState;
        if (n !== null && (n = n.dehydrated, n === null || n.data === "$?" || n.data === "$!")) return t;
      } else if (t.tag === 19 && t.memoizedProps.revealOrder !== void 0) {
        if ((t.flags & 128) !== 0) return t;
      } else if (t.child !== null) {
        t.child.return = t, t = t.child;
        continue;
      }
      if (t === e) break;
      for (; t.sibling === null; ) {
        if (t.return === null || t.return === e) return null;
        t = t.return;
      }
      t.sibling.return = t.return, t = t.sibling;
    }
    return null;
  }
  var Ko = [];
  function Vo() {
    for (var e = 0; e < Ko.length; e++) Ko[e]._workInProgressVersionPrimary = null;
    Ko.length = 0;
  }
  var il = Ne.ReactCurrentDispatcher, Bo = Ne.ReactCurrentBatchConfig, nn = 0, ae = null, he = null, ye = null, ul = !1, cr = !1, fr = 0, xf = 0;
  function Le() {
    throw Error(f(321));
  }
  function Wo(e, t) {
    if (t === null) return !1;
    for (var n = 0; n < t.length && n < e.length; n++) if (!it(e[n], t[n])) return !1;
    return !0;
  }
  function Qo(e, t, n, r, l, o) {
    if (nn = o, ae = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, il.current = e === null || e.memoizedState === null ? Pf : Lf, e = n(r, l), cr) {
      o = 0;
      do {
        if (cr = !1, fr = 0, 25 <= o) throw Error(f(301));
        o += 1, ye = he = null, t.updateQueue = null, il.current = zf, e = n(r, l);
      } while (cr);
    }
    if (il.current = cl, t = he !== null && he.next !== null, nn = 0, ye = he = ae = null, ul = !1, t) throw Error(f(300));
    return e;
  }
  function Yo() {
    var e = fr !== 0;
    return fr = 0, e;
  }
  function yt() {
    var e = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
    return ye === null ? ae.memoizedState = ye = e : ye = ye.next = e, ye;
  }
  function et() {
    if (he === null) {
      var e = ae.alternate;
      e = e !== null ? e.memoizedState : null;
    } else e = he.next;
    var t = ye === null ? ae.memoizedState : ye.next;
    if (t !== null) ye = t, he = e;
    else {
      if (e === null) throw Error(f(310));
      he = e, e = { memoizedState: he.memoizedState, baseState: he.baseState, baseQueue: he.baseQueue, queue: he.queue, next: null }, ye === null ? ae.memoizedState = ye = e : ye = ye.next = e;
    }
    return ye;
  }
  function dr(e, t) {
    return typeof t == "function" ? t(e) : t;
  }
  function Go(e) {
    var t = et(), n = t.queue;
    if (n === null) throw Error(f(311));
    n.lastRenderedReducer = e;
    var r = he, l = r.baseQueue, o = n.pending;
    if (o !== null) {
      if (l !== null) {
        var i = l.next;
        l.next = o.next, o.next = i;
      }
      r.baseQueue = l = o, n.pending = null;
    }
    if (l !== null) {
      o = l.next, r = r.baseState;
      var u = i = null, s = null, h = o;
      do {
        var w = h.lane;
        if ((nn & w) === w) s !== null && (s = s.next = { lane: 0, action: h.action, hasEagerState: h.hasEagerState, eagerState: h.eagerState, next: null }), r = h.hasEagerState ? h.eagerState : e(r, h.action);
        else {
          var k = {
            lane: w,
            action: h.action,
            hasEagerState: h.hasEagerState,
            eagerState: h.eagerState,
            next: null
          };
          s === null ? (u = s = k, i = r) : s = s.next = k, ae.lanes |= w, rn |= w;
        }
        h = h.next;
      } while (h !== null && h !== o);
      s === null ? i = r : s.next = u, it(r, t.memoizedState) || (Fe = !0), t.memoizedState = r, t.baseState = i, t.baseQueue = s, n.lastRenderedState = r;
    }
    if (e = n.interleaved, e !== null) {
      l = e;
      do
        o = l.lane, ae.lanes |= o, rn |= o, l = l.next;
      while (l !== e);
    } else l === null && (n.lanes = 0);
    return [t.memoizedState, n.dispatch];
  }
  function Xo(e) {
    var t = et(), n = t.queue;
    if (n === null) throw Error(f(311));
    n.lastRenderedReducer = e;
    var r = n.dispatch, l = n.pending, o = t.memoizedState;
    if (l !== null) {
      n.pending = null;
      var i = l = l.next;
      do
        o = e(o, i.action), i = i.next;
      while (i !== l);
      it(o, t.memoizedState) || (Fe = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
    }
    return [o, r];
  }
  function ys() {
  }
  function gs(e, t) {
    var n = ae, r = et(), l = t(), o = !it(r.memoizedState, l);
    if (o && (r.memoizedState = l, Fe = !0), r = r.queue, qo(Ss.bind(null, n, r, e), [e]), r.getSnapshot !== t || o || ye !== null && ye.memoizedState.tag & 1) {
      if (n.flags |= 2048, pr(9, ks.bind(null, n, r, l, t), void 0, null), ge === null) throw Error(f(349));
      (nn & 30) !== 0 || ws(n, t, l);
    }
    return l;
  }
  function ws(e, t, n) {
    e.flags |= 16384, e = { getSnapshot: t, value: n }, t = ae.updateQueue, t === null ? (t = { lastEffect: null, stores: null }, ae.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
  }
  function ks(e, t, n, r) {
    t.value = n, t.getSnapshot = r, Es(t) && xs(e);
  }
  function Ss(e, t, n) {
    return n(function() {
      Es(t) && xs(e);
    });
  }
  function Es(e) {
    var t = e.getSnapshot;
    e = e.value;
    try {
      var n = t();
      return !it(e, n);
    } catch {
      return !0;
    }
  }
  function xs(e) {
    var t = Ct(e, 1);
    t !== null && ft(t, e, 1, -1);
  }
  function Cs(e) {
    var t = yt();
    return typeof e == "function" && (e = e()), t.memoizedState = t.baseState = e, e = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: dr, lastRenderedState: e }, t.queue = e, e = e.dispatch = Nf.bind(null, ae, e), [t.memoizedState, e];
  }
  function pr(e, t, n, r) {
    return e = { tag: e, create: t, destroy: n, deps: r, next: null }, t = ae.updateQueue, t === null ? (t = { lastEffect: null, stores: null }, ae.updateQueue = t, t.lastEffect = e.next = e) : (n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e)), e;
  }
  function _s() {
    return et().memoizedState;
  }
  function sl(e, t, n, r) {
    var l = yt();
    ae.flags |= e, l.memoizedState = pr(1 | t, n, void 0, r === void 0 ? null : r);
  }
  function al(e, t, n, r) {
    var l = et();
    r = r === void 0 ? null : r;
    var o = void 0;
    if (he !== null) {
      var i = he.memoizedState;
      if (o = i.destroy, r !== null && Wo(r, i.deps)) {
        l.memoizedState = pr(t, n, o, r);
        return;
      }
    }
    ae.flags |= e, l.memoizedState = pr(1 | t, n, o, r);
  }
  function Ns(e, t) {
    return sl(8390656, 8, e, t);
  }
  function qo(e, t) {
    return al(2048, 8, e, t);
  }
  function Ps(e, t) {
    return al(4, 2, e, t);
  }
  function Ls(e, t) {
    return al(4, 4, e, t);
  }
  function zs(e, t) {
    if (typeof t == "function") return e = e(), t(e), function() {
      t(null);
    };
    if (t != null) return e = e(), t.current = e, function() {
      t.current = null;
    };
  }
  function Ts(e, t, n) {
    return n = n != null ? n.concat([e]) : null, al(4, 4, zs.bind(null, t, e), n);
  }
  function Zo() {
  }
  function Rs(e, t) {
    var n = et();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return r !== null && t !== null && Wo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
  }
  function Is(e, t) {
    var n = et();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return r !== null && t !== null && Wo(t, r[1]) ? r[0] : (e = e(), n.memoizedState = [e, t], e);
  }
  function js(e, t, n) {
    return (nn & 21) === 0 ? (e.baseState && (e.baseState = !1, Fe = !0), e.memoizedState = n) : (it(n, t) || (n = au(), ae.lanes |= n, rn |= n, e.baseState = !0), t);
  }
  function Cf(e, t) {
    var n = ee;
    ee = n !== 0 && 4 > n ? n : 4, e(!0);
    var r = Bo.transition;
    Bo.transition = {};
    try {
      e(!1), t();
    } finally {
      ee = n, Bo.transition = r;
    }
  }
  function Os() {
    return et().memoizedState;
  }
  function _f(e, t, n) {
    var r = Bt(e);
    if (n = { lane: r, action: n, hasEagerState: !1, eagerState: null, next: null }, Ms(e)) As(t, n);
    else if (n = ds(e, t, n, r), n !== null) {
      var l = je();
      ft(n, e, r, l), Ds(n, t, r);
    }
  }
  function Nf(e, t, n) {
    var r = Bt(e), l = { lane: r, action: n, hasEagerState: !1, eagerState: null, next: null };
    if (Ms(e)) As(t, l);
    else {
      var o = e.alternate;
      if (e.lanes === 0 && (o === null || o.lanes === 0) && (o = t.lastRenderedReducer, o !== null)) try {
        var i = t.lastRenderedState, u = o(i, n);
        if (l.hasEagerState = !0, l.eagerState = u, it(u, i)) {
          var s = t.interleaved;
          s === null ? (l.next = l, Fo(t)) : (l.next = s.next, s.next = l), t.interleaved = l;
          return;
        }
      } catch {
      } finally {
      }
      n = ds(e, t, l, r), n !== null && (l = je(), ft(n, e, r, l), Ds(n, t, r));
    }
  }
  function Ms(e) {
    var t = e.alternate;
    return e === ae || t !== null && t === ae;
  }
  function As(e, t) {
    cr = ul = !0;
    var n = e.pending;
    n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
  }
  function Ds(e, t, n) {
    if ((n & 4194240) !== 0) {
      var r = t.lanes;
      r &= e.pendingLanes, n |= r, t.lanes = n, Jl(e, n);
    }
  }
  var cl = { readContext: be, useCallback: Le, useContext: Le, useEffect: Le, useImperativeHandle: Le, useInsertionEffect: Le, useLayoutEffect: Le, useMemo: Le, useReducer: Le, useRef: Le, useState: Le, useDebugValue: Le, useDeferredValue: Le, useTransition: Le, useMutableSource: Le, useSyncExternalStore: Le, useId: Le, unstable_isNewReconciler: !1 }, Pf = { readContext: be, useCallback: function(e, t) {
    return yt().memoizedState = [e, t === void 0 ? null : t], e;
  }, useContext: be, useEffect: Ns, useImperativeHandle: function(e, t, n) {
    return n = n != null ? n.concat([e]) : null, sl(
      4194308,
      4,
      zs.bind(null, t, e),
      n
    );
  }, useLayoutEffect: function(e, t) {
    return sl(4194308, 4, e, t);
  }, useInsertionEffect: function(e, t) {
    return sl(4, 2, e, t);
  }, useMemo: function(e, t) {
    var n = yt();
    return t = t === void 0 ? null : t, e = e(), n.memoizedState = [e, t], e;
  }, useReducer: function(e, t, n) {
    var r = yt();
    return t = n !== void 0 ? n(t) : t, r.memoizedState = r.baseState = t, e = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: e, lastRenderedState: t }, r.queue = e, e = e.dispatch = _f.bind(null, ae, e), [r.memoizedState, e];
  }, useRef: function(e) {
    var t = yt();
    return e = { current: e }, t.memoizedState = e;
  }, useState: Cs, useDebugValue: Zo, useDeferredValue: function(e) {
    return yt().memoizedState = e;
  }, useTransition: function() {
    var e = Cs(!1), t = e[0];
    return e = Cf.bind(null, e[1]), yt().memoizedState = e, [t, e];
  }, useMutableSource: function() {
  }, useSyncExternalStore: function(e, t, n) {
    var r = ae, l = yt();
    if (ue) {
      if (n === void 0) throw Error(f(407));
      n = n();
    } else {
      if (n = t(), ge === null) throw Error(f(349));
      (nn & 30) !== 0 || ws(r, t, n);
    }
    l.memoizedState = n;
    var o = { value: n, getSnapshot: t };
    return l.queue = o, Ns(Ss.bind(
      null,
      r,
      o,
      e
    ), [e]), r.flags |= 2048, pr(9, ks.bind(null, r, o, n, t), void 0, null), n;
  }, useId: function() {
    var e = yt(), t = ge.identifierPrefix;
    if (ue) {
      var n = xt, r = Et;
      n = (r & ~(1 << 32 - ot(r) - 1)).toString(32) + n, t = ":" + t + "R" + n, n = fr++, 0 < n && (t += "H" + n.toString(32)), t += ":";
    } else n = xf++, t = ":" + t + "r" + n.toString(32) + ":";
    return e.memoizedState = t;
  }, unstable_isNewReconciler: !1 }, Lf = {
    readContext: be,
    useCallback: Rs,
    useContext: be,
    useEffect: qo,
    useImperativeHandle: Ts,
    useInsertionEffect: Ps,
    useLayoutEffect: Ls,
    useMemo: Is,
    useReducer: Go,
    useRef: _s,
    useState: function() {
      return Go(dr);
    },
    useDebugValue: Zo,
    useDeferredValue: function(e) {
      var t = et();
      return js(t, he.memoizedState, e);
    },
    useTransition: function() {
      var e = Go(dr)[0], t = et().memoizedState;
      return [e, t];
    },
    useMutableSource: ys,
    useSyncExternalStore: gs,
    useId: Os,
    unstable_isNewReconciler: !1
  }, zf = { readContext: be, useCallback: Rs, useContext: be, useEffect: qo, useImperativeHandle: Ts, useInsertionEffect: Ps, useLayoutEffect: Ls, useMemo: Is, useReducer: Xo, useRef: _s, useState: function() {
    return Xo(dr);
  }, useDebugValue: Zo, useDeferredValue: function(e) {
    var t = et();
    return he === null ? t.memoizedState = e : js(t, he.memoizedState, e);
  }, useTransition: function() {
    var e = Xo(dr)[0], t = et().memoizedState;
    return [e, t];
  }, useMutableSource: ys, useSyncExternalStore: gs, useId: Os, unstable_isNewReconciler: !1 };
  function st(e, t) {
    if (e && e.defaultProps) {
      t = L({}, t), e = e.defaultProps;
      for (var n in e) t[n] === void 0 && (t[n] = e[n]);
      return t;
    }
    return t;
  }
  function Jo(e, t, n, r) {
    t = e.memoizedState, n = n(r, t), n = n == null ? t : L({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
  }
  var fl = { isMounted: function(e) {
    return (e = e._reactInternals) ? Xt(e) === e : !1;
  }, enqueueSetState: function(e, t, n) {
    e = e._reactInternals;
    var r = je(), l = Bt(e), o = _t(r, l);
    o.payload = t, n != null && (o.callback = n), t = $t(e, o, l), t !== null && (ft(t, e, l, r), rl(t, e, l));
  }, enqueueReplaceState: function(e, t, n) {
    e = e._reactInternals;
    var r = je(), l = Bt(e), o = _t(r, l);
    o.tag = 1, o.payload = t, n != null && (o.callback = n), t = $t(e, o, l), t !== null && (ft(t, e, l, r), rl(t, e, l));
  }, enqueueForceUpdate: function(e, t) {
    e = e._reactInternals;
    var n = je(), r = Bt(e), l = _t(n, r);
    l.tag = 2, t != null && (l.callback = t), t = $t(e, l, r), t !== null && (ft(t, e, r, n), rl(t, e, r));
  } };
  function Fs(e, t, n, r, l, o, i) {
    return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, o, i) : t.prototype && t.prototype.isPureReactComponent ? !bn(n, r) || !bn(l, o) : !0;
  }
  function Us(e, t, n) {
    var r = !1, l = Dt, o = t.contextType;
    return typeof o == "object" && o !== null ? o = be(o) : (l = De(t) ? Zt : Pe.current, r = t.contextTypes, o = (r = r != null) ? Sn(e, l) : Dt), t = new t(n, o), e.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null, t.updater = fl, e.stateNode = t, t._reactInternals = e, r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = l, e.__reactInternalMemoizedMaskedChildContext = o), t;
  }
  function $s(e, t, n, r) {
    e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && fl.enqueueReplaceState(t, t.state, null);
  }
  function bo(e, t, n, r) {
    var l = e.stateNode;
    l.props = n, l.state = e.memoizedState, l.refs = {}, Uo(e);
    var o = t.contextType;
    typeof o == "object" && o !== null ? l.context = be(o) : (o = De(t) ? Zt : Pe.current, l.context = Sn(e, o)), l.state = e.memoizedState, o = t.getDerivedStateFromProps, typeof o == "function" && (Jo(e, t, o, n), l.state = e.memoizedState), typeof t.getDerivedStateFromProps == "function" || typeof l.getSnapshotBeforeUpdate == "function" || typeof l.UNSAFE_componentWillMount != "function" && typeof l.componentWillMount != "function" || (t = l.state, typeof l.componentWillMount == "function" && l.componentWillMount(), typeof l.UNSAFE_componentWillMount == "function" && l.UNSAFE_componentWillMount(), t !== l.state && fl.enqueueReplaceState(l, l.state, null), ll(e, n, l, r), l.state = e.memoizedState), typeof l.componentDidMount == "function" && (e.flags |= 4194308);
  }
  function zn(e, t) {
    try {
      var n = "", r = t;
      do
        n += X(r), r = r.return;
      while (r);
      var l = n;
    } catch (o) {
      l = `
Error generating stack: ` + o.message + `
` + o.stack;
    }
    return { value: e, source: t, stack: l, digest: null };
  }
  function ei(e, t, n) {
    return { value: e, source: null, stack: n ?? null, digest: t ?? null };
  }
  function ti(e, t) {
    try {
      console.error(t.value);
    } catch (n) {
      setTimeout(function() {
        throw n;
      });
    }
  }
  var Tf = typeof WeakMap == "function" ? WeakMap : Map;
  function Hs(e, t, n) {
    n = _t(-1, n), n.tag = 3, n.payload = { element: null };
    var r = t.value;
    return n.callback = function() {
      gl || (gl = !0, vi = r), ti(e, t);
    }, n;
  }
  function Ks(e, t, n) {
    n = _t(-1, n), n.tag = 3;
    var r = e.type.getDerivedStateFromError;
    if (typeof r == "function") {
      var l = t.value;
      n.payload = function() {
        return r(l);
      }, n.callback = function() {
        ti(e, t);
      };
    }
    var o = e.stateNode;
    return o !== null && typeof o.componentDidCatch == "function" && (n.callback = function() {
      ti(e, t), typeof r != "function" && (Kt === null ? Kt = /* @__PURE__ */ new Set([this]) : Kt.add(this));
      var i = t.stack;
      this.componentDidCatch(t.value, { componentStack: i !== null ? i : "" });
    }), n;
  }
  function Vs(e, t, n) {
    var r = e.pingCache;
    if (r === null) {
      r = e.pingCache = new Tf();
      var l = /* @__PURE__ */ new Set();
      r.set(t, l);
    } else l = r.get(t), l === void 0 && (l = /* @__PURE__ */ new Set(), r.set(t, l));
    l.has(n) || (l.add(n), e = Bf.bind(null, e, t, n), t.then(e, e));
  }
  function Bs(e) {
    do {
      var t;
      if ((t = e.tag === 13) && (t = e.memoizedState, t = t !== null ? t.dehydrated !== null : !0), t) return e;
      e = e.return;
    } while (e !== null);
    return null;
  }
  function Ws(e, t, n, r, l) {
    return (e.mode & 1) === 0 ? (e === t ? e.flags |= 65536 : (e.flags |= 128, n.flags |= 131072, n.flags &= -52805, n.tag === 1 && (n.alternate === null ? n.tag = 17 : (t = _t(-1, 1), t.tag = 2, $t(n, t, 1))), n.lanes |= 1), e) : (e.flags |= 65536, e.lanes = l, e);
  }
  var Rf = Ne.ReactCurrentOwner, Fe = !1;
  function Ie(e, t, n, r) {
    t.child = e === null ? fs(t, null, n, r) : _n(t, e.child, n, r);
  }
  function Qs(e, t, n, r, l) {
    n = n.render;
    var o = t.ref;
    return Pn(t, l), r = Qo(e, t, n, r, o, l), n = Yo(), e !== null && !Fe ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~l, Nt(e, t, l)) : (ue && n && zo(t), t.flags |= 1, Ie(e, t, r, l), t.child);
  }
  function Ys(e, t, n, r, l) {
    if (e === null) {
      var o = n.type;
      return typeof o == "function" && !xi(o) && o.defaultProps === void 0 && n.compare === null && n.defaultProps === void 0 ? (t.tag = 15, t.type = o, Gs(e, t, o, r, l)) : (e = Cl(n.type, null, r, t, t.mode, l), e.ref = t.ref, e.return = t, t.child = e);
    }
    if (o = e.child, (e.lanes & l) === 0) {
      var i = o.memoizedProps;
      if (n = n.compare, n = n !== null ? n : bn, n(i, r) && e.ref === t.ref) return Nt(e, t, l);
    }
    return t.flags |= 1, e = Qt(o, r), e.ref = t.ref, e.return = t, t.child = e;
  }
  function Gs(e, t, n, r, l) {
    if (e !== null) {
      var o = e.memoizedProps;
      if (bn(o, r) && e.ref === t.ref) if (Fe = !1, t.pendingProps = r = o, (e.lanes & l) !== 0) (e.flags & 131072) !== 0 && (Fe = !0);
      else return t.lanes = e.lanes, Nt(e, t, l);
    }
    return ni(e, t, n, r, l);
  }
  function Xs(e, t, n) {
    var r = t.pendingProps, l = r.children, o = e !== null ? e.memoizedState : null;
    if (r.mode === "hidden") if ((t.mode & 1) === 0) t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, re(Rn, Ge), Ge |= n;
    else {
      if ((n & 1073741824) === 0) return e = o !== null ? o.baseLanes | n : n, t.lanes = t.childLanes = 1073741824, t.memoizedState = { baseLanes: e, cachePool: null, transitions: null }, t.updateQueue = null, re(Rn, Ge), Ge |= e, null;
      t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, r = o !== null ? o.baseLanes : n, re(Rn, Ge), Ge |= r;
    }
    else o !== null ? (r = o.baseLanes | n, t.memoizedState = null) : r = n, re(Rn, Ge), Ge |= r;
    return Ie(e, t, l, n), t.child;
  }
  function qs(e, t) {
    var n = t.ref;
    (e === null && n !== null || e !== null && e.ref !== n) && (t.flags |= 512, t.flags |= 2097152);
  }
  function ni(e, t, n, r, l) {
    var o = De(n) ? Zt : Pe.current;
    return o = Sn(t, o), Pn(t, l), n = Qo(e, t, n, r, o, l), r = Yo(), e !== null && !Fe ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~l, Nt(e, t, l)) : (ue && r && zo(t), t.flags |= 1, Ie(e, t, n, l), t.child);
  }
  function Zs(e, t, n, r, l) {
    if (De(n)) {
      var o = !0;
      Xr(t);
    } else o = !1;
    if (Pn(t, l), t.stateNode === null) pl(e, t), Us(t, n, r), bo(t, n, r, l), r = !0;
    else if (e === null) {
      var i = t.stateNode, u = t.memoizedProps;
      i.props = u;
      var s = i.context, h = n.contextType;
      typeof h == "object" && h !== null ? h = be(h) : (h = De(n) ? Zt : Pe.current, h = Sn(t, h));
      var w = n.getDerivedStateFromProps, k = typeof w == "function" || typeof i.getSnapshotBeforeUpdate == "function";
      k || typeof i.UNSAFE_componentWillReceiveProps != "function" && typeof i.componentWillReceiveProps != "function" || (u !== r || s !== h) && $s(t, i, r, h), Ut = !1;
      var v = t.memoizedState;
      i.state = v, ll(t, r, i, l), s = t.memoizedState, u !== r || v !== s || Ae.current || Ut ? (typeof w == "function" && (Jo(t, n, w, r), s = t.memoizedState), (u = Ut || Fs(t, n, u, r, v, s, h)) ? (k || typeof i.UNSAFE_componentWillMount != "function" && typeof i.componentWillMount != "function" || (typeof i.componentWillMount == "function" && i.componentWillMount(), typeof i.UNSAFE_componentWillMount == "function" && i.UNSAFE_componentWillMount()), typeof i.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof i.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = s), i.props = r, i.state = s, i.context = h, r = u) : (typeof i.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
    } else {
      i = t.stateNode, ps(e, t), u = t.memoizedProps, h = t.type === t.elementType ? u : st(t.type, u), i.props = h, k = t.pendingProps, v = i.context, s = n.contextType, typeof s == "object" && s !== null ? s = be(s) : (s = De(n) ? Zt : Pe.current, s = Sn(t, s));
      var _ = n.getDerivedStateFromProps;
      (w = typeof _ == "function" || typeof i.getSnapshotBeforeUpdate == "function") || typeof i.UNSAFE_componentWillReceiveProps != "function" && typeof i.componentWillReceiveProps != "function" || (u !== k || v !== s) && $s(t, i, r, s), Ut = !1, v = t.memoizedState, i.state = v, ll(t, r, i, l);
      var z = t.memoizedState;
      u !== k || v !== z || Ae.current || Ut ? (typeof _ == "function" && (Jo(t, n, _, r), z = t.memoizedState), (h = Ut || Fs(t, n, h, r, v, z, s) || !1) ? (w || typeof i.UNSAFE_componentWillUpdate != "function" && typeof i.componentWillUpdate != "function" || (typeof i.componentWillUpdate == "function" && i.componentWillUpdate(r, z, s), typeof i.UNSAFE_componentWillUpdate == "function" && i.UNSAFE_componentWillUpdate(r, z, s)), typeof i.componentDidUpdate == "function" && (t.flags |= 4), typeof i.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof i.componentDidUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 4), typeof i.getSnapshotBeforeUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = z), i.props = r, i.state = z, i.context = s, r = h) : (typeof i.componentDidUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 4), typeof i.getSnapshotBeforeUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 1024), r = !1);
    }
    return ri(e, t, n, r, o, l);
  }
  function ri(e, t, n, r, l, o) {
    qs(e, t);
    var i = (t.flags & 128) !== 0;
    if (!r && !i) return l && ns(t, n, !1), Nt(e, t, o);
    r = t.stateNode, Rf.current = t;
    var u = i && typeof n.getDerivedStateFromError != "function" ? null : r.render();
    return t.flags |= 1, e !== null && i ? (t.child = _n(t, e.child, null, o), t.child = _n(t, null, u, o)) : Ie(e, t, u, o), t.memoizedState = r.state, l && ns(t, n, !0), t.child;
  }
  function Js(e) {
    var t = e.stateNode;
    t.pendingContext ? es(e, t.pendingContext, t.pendingContext !== t.context) : t.context && es(e, t.context, !1), $o(e, t.containerInfo);
  }
  function bs(e, t, n, r, l) {
    return Cn(), jo(l), t.flags |= 256, Ie(e, t, n, r), t.child;
  }
  var li = { dehydrated: null, treeContext: null, retryLane: 0 };
  function oi(e) {
    return { baseLanes: e, cachePool: null, transitions: null };
  }
  function ea(e, t, n) {
    var r = t.pendingProps, l = se.current, o = !1, i = (t.flags & 128) !== 0, u;
    if ((u = i) || (u = e !== null && e.memoizedState === null ? !1 : (l & 2) !== 0), u ? (o = !0, t.flags &= -129) : (e === null || e.memoizedState !== null) && (l |= 1), re(se, l & 1), e === null)
      return Io(t), e = t.memoizedState, e !== null && (e = e.dehydrated, e !== null) ? ((t.mode & 1) === 0 ? t.lanes = 1 : e.data === "$!" ? t.lanes = 8 : t.lanes = 1073741824, null) : (i = r.children, e = r.fallback, o ? (r = t.mode, o = t.child, i = { mode: "hidden", children: i }, (r & 1) === 0 && o !== null ? (o.childLanes = 0, o.pendingProps = i) : o = _l(i, r, 0, null), e = sn(e, r, n, null), o.return = t, e.return = t, o.sibling = e, t.child = o, t.child.memoizedState = oi(n), t.memoizedState = li, e) : ii(t, i));
    if (l = e.memoizedState, l !== null && (u = l.dehydrated, u !== null)) return If(e, t, i, r, u, l, n);
    if (o) {
      o = r.fallback, i = t.mode, l = e.child, u = l.sibling;
      var s = { mode: "hidden", children: r.children };
      return (i & 1) === 0 && t.child !== l ? (r = t.child, r.childLanes = 0, r.pendingProps = s, t.deletions = null) : (r = Qt(l, s), r.subtreeFlags = l.subtreeFlags & 14680064), u !== null ? o = Qt(u, o) : (o = sn(o, i, n, null), o.flags |= 2), o.return = t, r.return = t, r.sibling = o, t.child = r, r = o, o = t.child, i = e.child.memoizedState, i = i === null ? oi(n) : { baseLanes: i.baseLanes | n, cachePool: null, transitions: i.transitions }, o.memoizedState = i, o.childLanes = e.childLanes & ~n, t.memoizedState = li, r;
    }
    return o = e.child, e = o.sibling, r = Qt(o, { mode: "visible", children: r.children }), (t.mode & 1) === 0 && (r.lanes = n), r.return = t, r.sibling = null, e !== null && (n = t.deletions, n === null ? (t.deletions = [e], t.flags |= 16) : n.push(e)), t.child = r, t.memoizedState = null, r;
  }
  function ii(e, t) {
    return t = _l({ mode: "visible", children: t }, e.mode, 0, null), t.return = e, e.child = t;
  }
  function dl(e, t, n, r) {
    return r !== null && jo(r), _n(t, e.child, null, n), e = ii(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
  }
  function If(e, t, n, r, l, o, i) {
    if (n)
      return t.flags & 256 ? (t.flags &= -257, r = ei(Error(f(422))), dl(e, t, i, r)) : t.memoizedState !== null ? (t.child = e.child, t.flags |= 128, null) : (o = r.fallback, l = t.mode, r = _l({ mode: "visible", children: r.children }, l, 0, null), o = sn(o, l, i, null), o.flags |= 2, r.return = t, o.return = t, r.sibling = o, t.child = r, (t.mode & 1) !== 0 && _n(t, e.child, null, i), t.child.memoizedState = oi(i), t.memoizedState = li, o);
    if ((t.mode & 1) === 0) return dl(e, t, i, null);
    if (l.data === "$!") {
      if (r = l.nextSibling && l.nextSibling.dataset, r) var u = r.dgst;
      return r = u, o = Error(f(419)), r = ei(o, r, void 0), dl(e, t, i, r);
    }
    if (u = (i & e.childLanes) !== 0, Fe || u) {
      if (r = ge, r !== null) {
        switch (i & -i) {
          case 4:
            l = 2;
            break;
          case 16:
            l = 8;
            break;
          case 64:
          case 128:
          case 256:
          case 512:
          case 1024:
          case 2048:
          case 4096:
          case 8192:
          case 16384:
          case 32768:
          case 65536:
          case 131072:
          case 262144:
          case 524288:
          case 1048576:
          case 2097152:
          case 4194304:
          case 8388608:
          case 16777216:
          case 33554432:
          case 67108864:
            l = 32;
            break;
          case 536870912:
            l = 268435456;
            break;
          default:
            l = 0;
        }
        l = (l & (r.suspendedLanes | i)) !== 0 ? 0 : l, l !== 0 && l !== o.retryLane && (o.retryLane = l, Ct(e, l), ft(r, e, l, -1));
      }
      return Ei(), r = ei(Error(f(421))), dl(e, t, i, r);
    }
    return l.data === "$?" ? (t.flags |= 128, t.child = e.child, t = Wf.bind(null, e), l._reactRetry = t, null) : (e = o.treeContext, Ye = Mt(l.nextSibling), Qe = t, ue = !0, ut = null, e !== null && (Ze[Je++] = Et, Ze[Je++] = xt, Ze[Je++] = Jt, Et = e.id, xt = e.overflow, Jt = t), t = ii(t, r.children), t.flags |= 4096, t);
  }
  function ta(e, t, n) {
    e.lanes |= t;
    var r = e.alternate;
    r !== null && (r.lanes |= t), Do(e.return, t, n);
  }
  function ui(e, t, n, r, l) {
    var o = e.memoizedState;
    o === null ? e.memoizedState = { isBackwards: t, rendering: null, renderingStartTime: 0, last: r, tail: n, tailMode: l } : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = l);
  }
  function na(e, t, n) {
    var r = t.pendingProps, l = r.revealOrder, o = r.tail;
    if (Ie(e, t, r.children, n), r = se.current, (r & 2) !== 0) r = r & 1 | 2, t.flags |= 128;
    else {
      if (e !== null && (e.flags & 128) !== 0) e: for (e = t.child; e !== null; ) {
        if (e.tag === 13) e.memoizedState !== null && ta(e, n, t);
        else if (e.tag === 19) ta(e, n, t);
        else if (e.child !== null) {
          e.child.return = e, e = e.child;
          continue;
        }
        if (e === t) break e;
        for (; e.sibling === null; ) {
          if (e.return === null || e.return === t) break e;
          e = e.return;
        }
        e.sibling.return = e.return, e = e.sibling;
      }
      r &= 1;
    }
    if (re(se, r), (t.mode & 1) === 0) t.memoizedState = null;
    else switch (l) {
      case "forwards":
        for (n = t.child, l = null; n !== null; ) e = n.alternate, e !== null && ol(e) === null && (l = n), n = n.sibling;
        n = l, n === null ? (l = t.child, t.child = null) : (l = n.sibling, n.sibling = null), ui(t, !1, l, n, o);
        break;
      case "backwards":
        for (n = null, l = t.child, t.child = null; l !== null; ) {
          if (e = l.alternate, e !== null && ol(e) === null) {
            t.child = l;
            break;
          }
          e = l.sibling, l.sibling = n, n = l, l = e;
        }
        ui(t, !0, n, null, o);
        break;
      case "together":
        ui(t, !1, null, null, void 0);
        break;
      default:
        t.memoizedState = null;
    }
    return t.child;
  }
  function pl(e, t) {
    (t.mode & 1) === 0 && e !== null && (e.alternate = null, t.alternate = null, t.flags |= 2);
  }
  function Nt(e, t, n) {
    if (e !== null && (t.dependencies = e.dependencies), rn |= t.lanes, (n & t.childLanes) === 0) return null;
    if (e !== null && t.child !== e.child) throw Error(f(153));
    if (t.child !== null) {
      for (e = t.child, n = Qt(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null; ) e = e.sibling, n = n.sibling = Qt(e, e.pendingProps), n.return = t;
      n.sibling = null;
    }
    return t.child;
  }
  function jf(e, t, n) {
    switch (t.tag) {
      case 3:
        Js(t), Cn();
        break;
      case 5:
        vs(t);
        break;
      case 1:
        De(t.type) && Xr(t);
        break;
      case 4:
        $o(t, t.stateNode.containerInfo);
        break;
      case 10:
        var r = t.type._context, l = t.memoizedProps.value;
        re(tl, r._currentValue), r._currentValue = l;
        break;
      case 13:
        if (r = t.memoizedState, r !== null)
          return r.dehydrated !== null ? (re(se, se.current & 1), t.flags |= 128, null) : (n & t.child.childLanes) !== 0 ? ea(e, t, n) : (re(se, se.current & 1), e = Nt(e, t, n), e !== null ? e.sibling : null);
        re(se, se.current & 1);
        break;
      case 19:
        if (r = (n & t.childLanes) !== 0, (e.flags & 128) !== 0) {
          if (r) return na(e, t, n);
          t.flags |= 128;
        }
        if (l = t.memoizedState, l !== null && (l.rendering = null, l.tail = null, l.lastEffect = null), re(se, se.current), r) break;
        return null;
      case 22:
      case 23:
        return t.lanes = 0, Xs(e, t, n);
    }
    return Nt(e, t, n);
  }
  var ra, si, la, oa;
  ra = function(e, t) {
    for (var n = t.child; n !== null; ) {
      if (n.tag === 5 || n.tag === 6) e.appendChild(n.stateNode);
      else if (n.tag !== 4 && n.child !== null) {
        n.child.return = n, n = n.child;
        continue;
      }
      if (n === t) break;
      for (; n.sibling === null; ) {
        if (n.return === null || n.return === t) return;
        n = n.return;
      }
      n.sibling.return = n.return, n = n.sibling;
    }
  }, si = function() {
  }, la = function(e, t, n, r) {
    var l = e.memoizedProps;
    if (l !== r) {
      e = t.stateNode, tn(vt.current);
      var o = null;
      switch (n) {
        case "input":
          l = Al(e, l), r = Al(e, r), o = [];
          break;
        case "select":
          l = L({}, l, { value: void 0 }), r = L({}, r, { value: void 0 }), o = [];
          break;
        case "textarea":
          l = Ul(e, l), r = Ul(e, r), o = [];
          break;
        default:
          typeof l.onClick != "function" && typeof r.onClick == "function" && (e.onclick = Qr);
      }
      Hl(n, r);
      var i;
      n = null;
      for (h in l) if (!r.hasOwnProperty(h) && l.hasOwnProperty(h) && l[h] != null) if (h === "style") {
        var u = l[h];
        for (i in u) u.hasOwnProperty(i) && (n || (n = {}), n[i] = "");
      } else h !== "dangerouslySetInnerHTML" && h !== "children" && h !== "suppressContentEditableWarning" && h !== "suppressHydrationWarning" && h !== "autoFocus" && (j.hasOwnProperty(h) ? o || (o = []) : (o = o || []).push(h, null));
      for (h in r) {
        var s = r[h];
        if (u = l != null ? l[h] : void 0, r.hasOwnProperty(h) && s !== u && (s != null || u != null)) if (h === "style") if (u) {
          for (i in u) !u.hasOwnProperty(i) || s && s.hasOwnProperty(i) || (n || (n = {}), n[i] = "");
          for (i in s) s.hasOwnProperty(i) && u[i] !== s[i] && (n || (n = {}), n[i] = s[i]);
        } else n || (o || (o = []), o.push(
          h,
          n
        )), n = s;
        else h === "dangerouslySetInnerHTML" ? (s = s ? s.__html : void 0, u = u ? u.__html : void 0, s != null && u !== s && (o = o || []).push(h, s)) : h === "children" ? typeof s != "string" && typeof s != "number" || (o = o || []).push(h, "" + s) : h !== "suppressContentEditableWarning" && h !== "suppressHydrationWarning" && (j.hasOwnProperty(h) ? (s != null && h === "onScroll" && le("scroll", e), o || u === s || (o = [])) : (o = o || []).push(h, s));
      }
      n && (o = o || []).push("style", n);
      var h = o;
      (t.updateQueue = h) && (t.flags |= 4);
    }
  }, oa = function(e, t, n, r) {
    n !== r && (t.flags |= 4);
  };
  function mr(e, t) {
    if (!ue) switch (e.tailMode) {
      case "hidden":
        t = e.tail;
        for (var n = null; t !== null; ) t.alternate !== null && (n = t), t = t.sibling;
        n === null ? e.tail = null : n.sibling = null;
        break;
      case "collapsed":
        n = e.tail;
        for (var r = null; n !== null; ) n.alternate !== null && (r = n), n = n.sibling;
        r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
    }
  }
  function ze(e) {
    var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
    if (t) for (var l = e.child; l !== null; ) n |= l.lanes | l.childLanes, r |= l.subtreeFlags & 14680064, r |= l.flags & 14680064, l.return = e, l = l.sibling;
    else for (l = e.child; l !== null; ) n |= l.lanes | l.childLanes, r |= l.subtreeFlags, r |= l.flags, l.return = e, l = l.sibling;
    return e.subtreeFlags |= r, e.childLanes = n, t;
  }
  function Of(e, t, n) {
    var r = t.pendingProps;
    switch (To(t), t.tag) {
      case 2:
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return ze(t), null;
      case 1:
        return De(t.type) && Gr(), ze(t), null;
      case 3:
        return r = t.stateNode, Ln(), oe(Ae), oe(Pe), Vo(), r.pendingContext && (r.context = r.pendingContext, r.pendingContext = null), (e === null || e.child === null) && (br(t) ? t.flags |= 4 : e === null || e.memoizedState.isDehydrated && (t.flags & 256) === 0 || (t.flags |= 1024, ut !== null && (wi(ut), ut = null))), si(e, t), ze(t), null;
      case 5:
        Ho(t);
        var l = tn(ar.current);
        if (n = t.type, e !== null && t.stateNode != null) la(e, t, n, r, l), e.ref !== t.ref && (t.flags |= 512, t.flags |= 2097152);
        else {
          if (!r) {
            if (t.stateNode === null) throw Error(f(166));
            return ze(t), null;
          }
          if (e = tn(vt.current), br(t)) {
            r = t.stateNode, n = t.type;
            var o = t.memoizedProps;
            switch (r[ht] = t, r[lr] = o, e = (t.mode & 1) !== 0, n) {
              case "dialog":
                le("cancel", r), le("close", r);
                break;
              case "iframe":
              case "object":
              case "embed":
                le("load", r);
                break;
              case "video":
              case "audio":
                for (l = 0; l < tr.length; l++) le(tr[l], r);
                break;
              case "source":
                le("error", r);
                break;
              case "img":
              case "image":
              case "link":
                le(
                  "error",
                  r
                ), le("load", r);
                break;
              case "details":
                le("toggle", r);
                break;
              case "input":
                Ui(r, o), le("invalid", r);
                break;
              case "select":
                r._wrapperState = { wasMultiple: !!o.multiple }, le("invalid", r);
                break;
              case "textarea":
                Ki(r, o), le("invalid", r);
            }
            Hl(n, o), l = null;
            for (var i in o) if (o.hasOwnProperty(i)) {
              var u = o[i];
              i === "children" ? typeof u == "string" ? r.textContent !== u && (o.suppressHydrationWarning !== !0 && Wr(r.textContent, u, e), l = ["children", u]) : typeof u == "number" && r.textContent !== "" + u && (o.suppressHydrationWarning !== !0 && Wr(
                r.textContent,
                u,
                e
              ), l = ["children", "" + u]) : j.hasOwnProperty(i) && u != null && i === "onScroll" && le("scroll", r);
            }
            switch (n) {
              case "input":
                Er(r), Hi(r, o, !0);
                break;
              case "textarea":
                Er(r), Bi(r);
                break;
              case "select":
              case "option":
                break;
              default:
                typeof o.onClick == "function" && (r.onclick = Qr);
            }
            r = l, t.updateQueue = r, r !== null && (t.flags |= 4);
          } else {
            i = l.nodeType === 9 ? l : l.ownerDocument, e === "http://www.w3.org/1999/xhtml" && (e = Wi(n)), e === "http://www.w3.org/1999/xhtml" ? n === "script" ? (e = i.createElement("div"), e.innerHTML = "<script><\/script>", e = e.removeChild(e.firstChild)) : typeof r.is == "string" ? e = i.createElement(n, { is: r.is }) : (e = i.createElement(n), n === "select" && (i = e, r.multiple ? i.multiple = !0 : r.size && (i.size = r.size))) : e = i.createElementNS(e, n), e[ht] = t, e[lr] = r, ra(e, t, !1, !1), t.stateNode = e;
            e: {
              switch (i = Kl(n, r), n) {
                case "dialog":
                  le("cancel", e), le("close", e), l = r;
                  break;
                case "iframe":
                case "object":
                case "embed":
                  le("load", e), l = r;
                  break;
                case "video":
                case "audio":
                  for (l = 0; l < tr.length; l++) le(tr[l], e);
                  l = r;
                  break;
                case "source":
                  le("error", e), l = r;
                  break;
                case "img":
                case "image":
                case "link":
                  le(
                    "error",
                    e
                  ), le("load", e), l = r;
                  break;
                case "details":
                  le("toggle", e), l = r;
                  break;
                case "input":
                  Ui(e, r), l = Al(e, r), le("invalid", e);
                  break;
                case "option":
                  l = r;
                  break;
                case "select":
                  e._wrapperState = { wasMultiple: !!r.multiple }, l = L({}, r, { value: void 0 }), le("invalid", e);
                  break;
                case "textarea":
                  Ki(e, r), l = Ul(e, r), le("invalid", e);
                  break;
                default:
                  l = r;
              }
              Hl(n, l), u = l;
              for (o in u) if (u.hasOwnProperty(o)) {
                var s = u[o];
                o === "style" ? Gi(e, s) : o === "dangerouslySetInnerHTML" ? (s = s ? s.__html : void 0, s != null && Qi(e, s)) : o === "children" ? typeof s == "string" ? (n !== "textarea" || s !== "") && An(e, s) : typeof s == "number" && An(e, "" + s) : o !== "suppressContentEditableWarning" && o !== "suppressHydrationWarning" && o !== "autoFocus" && (j.hasOwnProperty(o) ? s != null && o === "onScroll" && le("scroll", e) : s != null && Ke(e, o, s, i));
              }
              switch (n) {
                case "input":
                  Er(e), Hi(e, r, !1);
                  break;
                case "textarea":
                  Er(e), Bi(e);
                  break;
                case "option":
                  r.value != null && e.setAttribute("value", "" + b(r.value));
                  break;
                case "select":
                  e.multiple = !!r.multiple, o = r.value, o != null ? an(e, !!r.multiple, o, !1) : r.defaultValue != null && an(
                    e,
                    !!r.multiple,
                    r.defaultValue,
                    !0
                  );
                  break;
                default:
                  typeof l.onClick == "function" && (e.onclick = Qr);
              }
              switch (n) {
                case "button":
                case "input":
                case "select":
                case "textarea":
                  r = !!r.autoFocus;
                  break e;
                case "img":
                  r = !0;
                  break e;
                default:
                  r = !1;
              }
            }
            r && (t.flags |= 4);
          }
          t.ref !== null && (t.flags |= 512, t.flags |= 2097152);
        }
        return ze(t), null;
      case 6:
        if (e && t.stateNode != null) oa(e, t, e.memoizedProps, r);
        else {
          if (typeof r != "string" && t.stateNode === null) throw Error(f(166));
          if (n = tn(ar.current), tn(vt.current), br(t)) {
            if (r = t.stateNode, n = t.memoizedProps, r[ht] = t, (o = r.nodeValue !== n) && (e = Qe, e !== null)) switch (e.tag) {
              case 3:
                Wr(r.nodeValue, n, (e.mode & 1) !== 0);
                break;
              case 5:
                e.memoizedProps.suppressHydrationWarning !== !0 && Wr(r.nodeValue, n, (e.mode & 1) !== 0);
            }
            o && (t.flags |= 4);
          } else r = (n.nodeType === 9 ? n : n.ownerDocument).createTextNode(r), r[ht] = t, t.stateNode = r;
        }
        return ze(t), null;
      case 13:
        if (oe(se), r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
          if (ue && Ye !== null && (t.mode & 1) !== 0 && (t.flags & 128) === 0) ss(), Cn(), t.flags |= 98560, o = !1;
          else if (o = br(t), r !== null && r.dehydrated !== null) {
            if (e === null) {
              if (!o) throw Error(f(318));
              if (o = t.memoizedState, o = o !== null ? o.dehydrated : null, !o) throw Error(f(317));
              o[ht] = t;
            } else Cn(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            ze(t), o = !1;
          } else ut !== null && (wi(ut), ut = null), o = !0;
          if (!o) return t.flags & 65536 ? t : null;
        }
        return (t.flags & 128) !== 0 ? (t.lanes = n, t) : (r = r !== null, r !== (e !== null && e.memoizedState !== null) && r && (t.child.flags |= 8192, (t.mode & 1) !== 0 && (e === null || (se.current & 1) !== 0 ? ve === 0 && (ve = 3) : Ei())), t.updateQueue !== null && (t.flags |= 4), ze(t), null);
      case 4:
        return Ln(), si(e, t), e === null && nr(t.stateNode.containerInfo), ze(t), null;
      case 10:
        return Ao(t.type._context), ze(t), null;
      case 17:
        return De(t.type) && Gr(), ze(t), null;
      case 19:
        if (oe(se), o = t.memoizedState, o === null) return ze(t), null;
        if (r = (t.flags & 128) !== 0, i = o.rendering, i === null) if (r) mr(o, !1);
        else {
          if (ve !== 0 || e !== null && (e.flags & 128) !== 0) for (e = t.child; e !== null; ) {
            if (i = ol(e), i !== null) {
              for (t.flags |= 128, mr(o, !1), r = i.updateQueue, r !== null && (t.updateQueue = r, t.flags |= 4), t.subtreeFlags = 0, r = n, n = t.child; n !== null; ) o = n, e = r, o.flags &= 14680066, i = o.alternate, i === null ? (o.childLanes = 0, o.lanes = e, o.child = null, o.subtreeFlags = 0, o.memoizedProps = null, o.memoizedState = null, o.updateQueue = null, o.dependencies = null, o.stateNode = null) : (o.childLanes = i.childLanes, o.lanes = i.lanes, o.child = i.child, o.subtreeFlags = 0, o.deletions = null, o.memoizedProps = i.memoizedProps, o.memoizedState = i.memoizedState, o.updateQueue = i.updateQueue, o.type = i.type, e = i.dependencies, o.dependencies = e === null ? null : { lanes: e.lanes, firstContext: e.firstContext }), n = n.sibling;
              return re(se, se.current & 1 | 2), t.child;
            }
            e = e.sibling;
          }
          o.tail !== null && de() > In && (t.flags |= 128, r = !0, mr(o, !1), t.lanes = 4194304);
        }
        else {
          if (!r) if (e = ol(i), e !== null) {
            if (t.flags |= 128, r = !0, n = e.updateQueue, n !== null && (t.updateQueue = n, t.flags |= 4), mr(o, !0), o.tail === null && o.tailMode === "hidden" && !i.alternate && !ue) return ze(t), null;
          } else 2 * de() - o.renderingStartTime > In && n !== 1073741824 && (t.flags |= 128, r = !0, mr(o, !1), t.lanes = 4194304);
          o.isBackwards ? (i.sibling = t.child, t.child = i) : (n = o.last, n !== null ? n.sibling = i : t.child = i, o.last = i);
        }
        return o.tail !== null ? (t = o.tail, o.rendering = t, o.tail = t.sibling, o.renderingStartTime = de(), t.sibling = null, n = se.current, re(se, r ? n & 1 | 2 : n & 1), t) : (ze(t), null);
      case 22:
      case 23:
        return Si(), r = t.memoizedState !== null, e !== null && e.memoizedState !== null !== r && (t.flags |= 8192), r && (t.mode & 1) !== 0 ? (Ge & 1073741824) !== 0 && (ze(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : ze(t), null;
      case 24:
        return null;
      case 25:
        return null;
    }
    throw Error(f(156, t.tag));
  }
  function Mf(e, t) {
    switch (To(t), t.tag) {
      case 1:
        return De(t.type) && Gr(), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
      case 3:
        return Ln(), oe(Ae), oe(Pe), Vo(), e = t.flags, (e & 65536) !== 0 && (e & 128) === 0 ? (t.flags = e & -65537 | 128, t) : null;
      case 5:
        return Ho(t), null;
      case 13:
        if (oe(se), e = t.memoizedState, e !== null && e.dehydrated !== null) {
          if (t.alternate === null) throw Error(f(340));
          Cn();
        }
        return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
      case 19:
        return oe(se), null;
      case 4:
        return Ln(), null;
      case 10:
        return Ao(t.type._context), null;
      case 22:
      case 23:
        return Si(), null;
      case 24:
        return null;
      default:
        return null;
    }
  }
  var ml = !1, Te = !1, Af = typeof WeakSet == "function" ? WeakSet : Set, P = null;
  function Tn(e, t) {
    var n = e.ref;
    if (n !== null) if (typeof n == "function") try {
      n(null);
    } catch (r) {
      fe(e, t, r);
    }
    else n.current = null;
  }
  function ai(e, t, n) {
    try {
      n();
    } catch (r) {
      fe(e, t, r);
    }
  }
  var ia = !1;
  function Df(e, t) {
    if (So = Or, e = Fu(), po(e)) {
      if ("selectionStart" in e) var n = { start: e.selectionStart, end: e.selectionEnd };
      else e: {
        n = (n = e.ownerDocument) && n.defaultView || window;
        var r = n.getSelection && n.getSelection();
        if (r && r.rangeCount !== 0) {
          n = r.anchorNode;
          var l = r.anchorOffset, o = r.focusNode;
          r = r.focusOffset;
          try {
            n.nodeType, o.nodeType;
          } catch {
            n = null;
            break e;
          }
          var i = 0, u = -1, s = -1, h = 0, w = 0, k = e, v = null;
          t: for (; ; ) {
            for (var _; k !== n || l !== 0 && k.nodeType !== 3 || (u = i + l), k !== o || r !== 0 && k.nodeType !== 3 || (s = i + r), k.nodeType === 3 && (i += k.nodeValue.length), (_ = k.firstChild) !== null; )
              v = k, k = _;
            for (; ; ) {
              if (k === e) break t;
              if (v === n && ++h === l && (u = i), v === o && ++w === r && (s = i), (_ = k.nextSibling) !== null) break;
              k = v, v = k.parentNode;
            }
            k = _;
          }
          n = u === -1 || s === -1 ? null : { start: u, end: s };
        } else n = null;
      }
      n = n || { start: 0, end: 0 };
    } else n = null;
    for (Eo = { focusedElem: e, selectionRange: n }, Or = !1, P = t; P !== null; ) if (t = P, e = t.child, (t.subtreeFlags & 1028) !== 0 && e !== null) e.return = t, P = e;
    else for (; P !== null; ) {
      t = P;
      try {
        var z = t.alternate;
        if ((t.flags & 1024) !== 0) switch (t.tag) {
          case 0:
          case 11:
          case 15:
            break;
          case 1:
            if (z !== null) {
              var R = z.memoizedProps, pe = z.memoizedState, p = t.stateNode, c = p.getSnapshotBeforeUpdate(t.elementType === t.type ? R : st(t.type, R), pe);
              p.__reactInternalSnapshotBeforeUpdate = c;
            }
            break;
          case 3:
            var m = t.stateNode.containerInfo;
            m.nodeType === 1 ? m.textContent = "" : m.nodeType === 9 && m.documentElement && m.removeChild(m.documentElement);
            break;
          case 5:
          case 6:
          case 4:
          case 17:
            break;
          default:
            throw Error(f(163));
        }
      } catch (S) {
        fe(t, t.return, S);
      }
      if (e = t.sibling, e !== null) {
        e.return = t.return, P = e;
        break;
      }
      P = t.return;
    }
    return z = ia, ia = !1, z;
  }
  function hr(e, t, n) {
    var r = t.updateQueue;
    if (r = r !== null ? r.lastEffect : null, r !== null) {
      var l = r = r.next;
      do {
        if ((l.tag & e) === e) {
          var o = l.destroy;
          l.destroy = void 0, o !== void 0 && ai(t, n, o);
        }
        l = l.next;
      } while (l !== r);
    }
  }
  function hl(e, t) {
    if (t = t.updateQueue, t = t !== null ? t.lastEffect : null, t !== null) {
      var n = t = t.next;
      do {
        if ((n.tag & e) === e) {
          var r = n.create;
          n.destroy = r();
        }
        n = n.next;
      } while (n !== t);
    }
  }
  function ci(e) {
    var t = e.ref;
    if (t !== null) {
      var n = e.stateNode;
      switch (e.tag) {
        case 5:
          e = n;
          break;
        default:
          e = n;
      }
      typeof t == "function" ? t(e) : t.current = e;
    }
  }
  function ua(e) {
    var t = e.alternate;
    t !== null && (e.alternate = null, ua(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && (delete t[ht], delete t[lr], delete t[No], delete t[wf], delete t[kf])), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
  }
  function sa(e) {
    return e.tag === 5 || e.tag === 3 || e.tag === 4;
  }
  function aa(e) {
    e: for (; ; ) {
      for (; e.sibling === null; ) {
        if (e.return === null || sa(e.return)) return null;
        e = e.return;
      }
      for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18; ) {
        if (e.flags & 2 || e.child === null || e.tag === 4) continue e;
        e.child.return = e, e = e.child;
      }
      if (!(e.flags & 2)) return e.stateNode;
    }
  }
  function fi(e, t, n) {
    var r = e.tag;
    if (r === 5 || r === 6) e = e.stateNode, t ? n.nodeType === 8 ? n.parentNode.insertBefore(e, t) : n.insertBefore(e, t) : (n.nodeType === 8 ? (t = n.parentNode, t.insertBefore(e, n)) : (t = n, t.appendChild(e)), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = Qr));
    else if (r !== 4 && (e = e.child, e !== null)) for (fi(e, t, n), e = e.sibling; e !== null; ) fi(e, t, n), e = e.sibling;
  }
  function di(e, t, n) {
    var r = e.tag;
    if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
    else if (r !== 4 && (e = e.child, e !== null)) for (di(e, t, n), e = e.sibling; e !== null; ) di(e, t, n), e = e.sibling;
  }
  var xe = null, at = !1;
  function Ht(e, t, n) {
    for (n = n.child; n !== null; ) ca(e, t, n), n = n.sibling;
  }
  function ca(e, t, n) {
    if (mt && typeof mt.onCommitFiberUnmount == "function") try {
      mt.onCommitFiberUnmount(Lr, n);
    } catch {
    }
    switch (n.tag) {
      case 5:
        Te || Tn(n, t);
      case 6:
        var r = xe, l = at;
        xe = null, Ht(e, t, n), xe = r, at = l, xe !== null && (at ? (e = xe, n = n.stateNode, e.nodeType === 8 ? e.parentNode.removeChild(n) : e.removeChild(n)) : xe.removeChild(n.stateNode));
        break;
      case 18:
        xe !== null && (at ? (e = xe, n = n.stateNode, e.nodeType === 8 ? _o(e.parentNode, n) : e.nodeType === 1 && _o(e, n), Yn(e)) : _o(xe, n.stateNode));
        break;
      case 4:
        r = xe, l = at, xe = n.stateNode.containerInfo, at = !0, Ht(e, t, n), xe = r, at = l;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        if (!Te && (r = n.updateQueue, r !== null && (r = r.lastEffect, r !== null))) {
          l = r = r.next;
          do {
            var o = l, i = o.destroy;
            o = o.tag, i !== void 0 && ((o & 2) !== 0 || (o & 4) !== 0) && ai(n, t, i), l = l.next;
          } while (l !== r);
        }
        Ht(e, t, n);
        break;
      case 1:
        if (!Te && (Tn(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function")) try {
          r.props = n.memoizedProps, r.state = n.memoizedState, r.componentWillUnmount();
        } catch (u) {
          fe(n, t, u);
        }
        Ht(e, t, n);
        break;
      case 21:
        Ht(e, t, n);
        break;
      case 22:
        n.mode & 1 ? (Te = (r = Te) || n.memoizedState !== null, Ht(e, t, n), Te = r) : Ht(e, t, n);
        break;
      default:
        Ht(e, t, n);
    }
  }
  function fa(e) {
    var t = e.updateQueue;
    if (t !== null) {
      e.updateQueue = null;
      var n = e.stateNode;
      n === null && (n = e.stateNode = new Af()), t.forEach(function(r) {
        var l = Qf.bind(null, e, r);
        n.has(r) || (n.add(r), r.then(l, l));
      });
    }
  }
  function ct(e, t) {
    var n = t.deletions;
    if (n !== null) for (var r = 0; r < n.length; r++) {
      var l = n[r];
      try {
        var o = e, i = t, u = i;
        e: for (; u !== null; ) {
          switch (u.tag) {
            case 5:
              xe = u.stateNode, at = !1;
              break e;
            case 3:
              xe = u.stateNode.containerInfo, at = !0;
              break e;
            case 4:
              xe = u.stateNode.containerInfo, at = !0;
              break e;
          }
          u = u.return;
        }
        if (xe === null) throw Error(f(160));
        ca(o, i, l), xe = null, at = !1;
        var s = l.alternate;
        s !== null && (s.return = null), l.return = null;
      } catch (h) {
        fe(l, t, h);
      }
    }
    if (t.subtreeFlags & 12854) for (t = t.child; t !== null; ) da(t, e), t = t.sibling;
  }
  function da(e, t) {
    var n = e.alternate, r = e.flags;
    switch (e.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (ct(t, e), gt(e), r & 4) {
          try {
            hr(3, e, e.return), hl(3, e);
          } catch (R) {
            fe(e, e.return, R);
          }
          try {
            hr(5, e, e.return);
          } catch (R) {
            fe(e, e.return, R);
          }
        }
        break;
      case 1:
        ct(t, e), gt(e), r & 512 && n !== null && Tn(n, n.return);
        break;
      case 5:
        if (ct(t, e), gt(e), r & 512 && n !== null && Tn(n, n.return), e.flags & 32) {
          var l = e.stateNode;
          try {
            An(l, "");
          } catch (R) {
            fe(e, e.return, R);
          }
        }
        if (r & 4 && (l = e.stateNode, l != null)) {
          var o = e.memoizedProps, i = n !== null ? n.memoizedProps : o, u = e.type, s = e.updateQueue;
          if (e.updateQueue = null, s !== null) try {
            u === "input" && o.type === "radio" && o.name != null && $i(l, o), Kl(u, i);
            var h = Kl(u, o);
            for (i = 0; i < s.length; i += 2) {
              var w = s[i], k = s[i + 1];
              w === "style" ? Gi(l, k) : w === "dangerouslySetInnerHTML" ? Qi(l, k) : w === "children" ? An(l, k) : Ke(l, w, k, h);
            }
            switch (u) {
              case "input":
                Dl(l, o);
                break;
              case "textarea":
                Vi(l, o);
                break;
              case "select":
                var v = l._wrapperState.wasMultiple;
                l._wrapperState.wasMultiple = !!o.multiple;
                var _ = o.value;
                _ != null ? an(l, !!o.multiple, _, !1) : v !== !!o.multiple && (o.defaultValue != null ? an(
                  l,
                  !!o.multiple,
                  o.defaultValue,
                  !0
                ) : an(l, !!o.multiple, o.multiple ? [] : "", !1));
            }
            l[lr] = o;
          } catch (R) {
            fe(e, e.return, R);
          }
        }
        break;
      case 6:
        if (ct(t, e), gt(e), r & 4) {
          if (e.stateNode === null) throw Error(f(162));
          l = e.stateNode, o = e.memoizedProps;
          try {
            l.nodeValue = o;
          } catch (R) {
            fe(e, e.return, R);
          }
        }
        break;
      case 3:
        if (ct(t, e), gt(e), r & 4 && n !== null && n.memoizedState.isDehydrated) try {
          Yn(t.containerInfo);
        } catch (R) {
          fe(e, e.return, R);
        }
        break;
      case 4:
        ct(t, e), gt(e);
        break;
      case 13:
        ct(t, e), gt(e), l = e.child, l.flags & 8192 && (o = l.memoizedState !== null, l.stateNode.isHidden = o, !o || l.alternate !== null && l.alternate.memoizedState !== null || (hi = de())), r & 4 && fa(e);
        break;
      case 22:
        if (w = n !== null && n.memoizedState !== null, e.mode & 1 ? (Te = (h = Te) || w, ct(t, e), Te = h) : ct(t, e), gt(e), r & 8192) {
          if (h = e.memoizedState !== null, (e.stateNode.isHidden = h) && !w && (e.mode & 1) !== 0) for (P = e, w = e.child; w !== null; ) {
            for (k = P = w; P !== null; ) {
              switch (v = P, _ = v.child, v.tag) {
                case 0:
                case 11:
                case 14:
                case 15:
                  hr(4, v, v.return);
                  break;
                case 1:
                  Tn(v, v.return);
                  var z = v.stateNode;
                  if (typeof z.componentWillUnmount == "function") {
                    r = v, n = v.return;
                    try {
                      t = r, z.props = t.memoizedProps, z.state = t.memoizedState, z.componentWillUnmount();
                    } catch (R) {
                      fe(r, n, R);
                    }
                  }
                  break;
                case 5:
                  Tn(v, v.return);
                  break;
                case 22:
                  if (v.memoizedState !== null) {
                    ha(k);
                    continue;
                  }
              }
              _ !== null ? (_.return = v, P = _) : ha(k);
            }
            w = w.sibling;
          }
          e: for (w = null, k = e; ; ) {
            if (k.tag === 5) {
              if (w === null) {
                w = k;
                try {
                  l = k.stateNode, h ? (o = l.style, typeof o.setProperty == "function" ? o.setProperty("display", "none", "important") : o.display = "none") : (u = k.stateNode, s = k.memoizedProps.style, i = s != null && s.hasOwnProperty("display") ? s.display : null, u.style.display = Yi("display", i));
                } catch (R) {
                  fe(e, e.return, R);
                }
              }
            } else if (k.tag === 6) {
              if (w === null) try {
                k.stateNode.nodeValue = h ? "" : k.memoizedProps;
              } catch (R) {
                fe(e, e.return, R);
              }
            } else if ((k.tag !== 22 && k.tag !== 23 || k.memoizedState === null || k === e) && k.child !== null) {
              k.child.return = k, k = k.child;
              continue;
            }
            if (k === e) break e;
            for (; k.sibling === null; ) {
              if (k.return === null || k.return === e) break e;
              w === k && (w = null), k = k.return;
            }
            w === k && (w = null), k.sibling.return = k.return, k = k.sibling;
          }
        }
        break;
      case 19:
        ct(t, e), gt(e), r & 4 && fa(e);
        break;
      case 21:
        break;
      default:
        ct(
          t,
          e
        ), gt(e);
    }
  }
  function gt(e) {
    var t = e.flags;
    if (t & 2) {
      try {
        e: {
          for (var n = e.return; n !== null; ) {
            if (sa(n)) {
              var r = n;
              break e;
            }
            n = n.return;
          }
          throw Error(f(160));
        }
        switch (r.tag) {
          case 5:
            var l = r.stateNode;
            r.flags & 32 && (An(l, ""), r.flags &= -33);
            var o = aa(e);
            di(e, o, l);
            break;
          case 3:
          case 4:
            var i = r.stateNode.containerInfo, u = aa(e);
            fi(e, u, i);
            break;
          default:
            throw Error(f(161));
        }
      } catch (s) {
        fe(e, e.return, s);
      }
      e.flags &= -3;
    }
    t & 4096 && (e.flags &= -4097);
  }
  function Ff(e, t, n) {
    P = e, pa(e);
  }
  function pa(e, t, n) {
    for (var r = (e.mode & 1) !== 0; P !== null; ) {
      var l = P, o = l.child;
      if (l.tag === 22 && r) {
        var i = l.memoizedState !== null || ml;
        if (!i) {
          var u = l.alternate, s = u !== null && u.memoizedState !== null || Te;
          u = ml;
          var h = Te;
          if (ml = i, (Te = s) && !h) for (P = l; P !== null; ) i = P, s = i.child, i.tag === 22 && i.memoizedState !== null ? va(l) : s !== null ? (s.return = i, P = s) : va(l);
          for (; o !== null; ) P = o, pa(o), o = o.sibling;
          P = l, ml = u, Te = h;
        }
        ma(e);
      } else (l.subtreeFlags & 8772) !== 0 && o !== null ? (o.return = l, P = o) : ma(e);
    }
  }
  function ma(e) {
    for (; P !== null; ) {
      var t = P;
      if ((t.flags & 8772) !== 0) {
        var n = t.alternate;
        try {
          if ((t.flags & 8772) !== 0) switch (t.tag) {
            case 0:
            case 11:
            case 15:
              Te || hl(5, t);
              break;
            case 1:
              var r = t.stateNode;
              if (t.flags & 4 && !Te) if (n === null) r.componentDidMount();
              else {
                var l = t.elementType === t.type ? n.memoizedProps : st(t.type, n.memoizedProps);
                r.componentDidUpdate(l, n.memoizedState, r.__reactInternalSnapshotBeforeUpdate);
              }
              var o = t.updateQueue;
              o !== null && hs(t, o, r);
              break;
            case 3:
              var i = t.updateQueue;
              if (i !== null) {
                if (n = null, t.child !== null) switch (t.child.tag) {
                  case 5:
                    n = t.child.stateNode;
                    break;
                  case 1:
                    n = t.child.stateNode;
                }
                hs(t, i, n);
              }
              break;
            case 5:
              var u = t.stateNode;
              if (n === null && t.flags & 4) {
                n = u;
                var s = t.memoizedProps;
                switch (t.type) {
                  case "button":
                  case "input":
                  case "select":
                  case "textarea":
                    s.autoFocus && n.focus();
                    break;
                  case "img":
                    s.src && (n.src = s.src);
                }
              }
              break;
            case 6:
              break;
            case 4:
              break;
            case 12:
              break;
            case 13:
              if (t.memoizedState === null) {
                var h = t.alternate;
                if (h !== null) {
                  var w = h.memoizedState;
                  if (w !== null) {
                    var k = w.dehydrated;
                    k !== null && Yn(k);
                  }
                }
              }
              break;
            case 19:
            case 17:
            case 21:
            case 22:
            case 23:
            case 25:
              break;
            default:
              throw Error(f(163));
          }
          Te || t.flags & 512 && ci(t);
        } catch (v) {
          fe(t, t.return, v);
        }
      }
      if (t === e) {
        P = null;
        break;
      }
      if (n = t.sibling, n !== null) {
        n.return = t.return, P = n;
        break;
      }
      P = t.return;
    }
  }
  function ha(e) {
    for (; P !== null; ) {
      var t = P;
      if (t === e) {
        P = null;
        break;
      }
      var n = t.sibling;
      if (n !== null) {
        n.return = t.return, P = n;
        break;
      }
      P = t.return;
    }
  }
  function va(e) {
    for (; P !== null; ) {
      var t = P;
      try {
        switch (t.tag) {
          case 0:
          case 11:
          case 15:
            var n = t.return;
            try {
              hl(4, t);
            } catch (s) {
              fe(t, n, s);
            }
            break;
          case 1:
            var r = t.stateNode;
            if (typeof r.componentDidMount == "function") {
              var l = t.return;
              try {
                r.componentDidMount();
              } catch (s) {
                fe(t, l, s);
              }
            }
            var o = t.return;
            try {
              ci(t);
            } catch (s) {
              fe(t, o, s);
            }
            break;
          case 5:
            var i = t.return;
            try {
              ci(t);
            } catch (s) {
              fe(t, i, s);
            }
        }
      } catch (s) {
        fe(t, t.return, s);
      }
      if (t === e) {
        P = null;
        break;
      }
      var u = t.sibling;
      if (u !== null) {
        u.return = t.return, P = u;
        break;
      }
      P = t.return;
    }
  }
  var Uf = Math.ceil, vl = Ne.ReactCurrentDispatcher, pi = Ne.ReactCurrentOwner, tt = Ne.ReactCurrentBatchConfig, G = 0, ge = null, me = null, Ce = 0, Ge = 0, Rn = At(0), ve = 0, vr = null, rn = 0, yl = 0, mi = 0, yr = null, Ue = null, hi = 0, In = 1 / 0, Pt = null, gl = !1, vi = null, Kt = null, wl = !1, Vt = null, kl = 0, gr = 0, yi = null, Sl = -1, El = 0;
  function je() {
    return (G & 6) !== 0 ? de() : Sl !== -1 ? Sl : Sl = de();
  }
  function Bt(e) {
    return (e.mode & 1) === 0 ? 1 : (G & 2) !== 0 && Ce !== 0 ? Ce & -Ce : Ef.transition !== null ? (El === 0 && (El = au()), El) : (e = ee, e !== 0 || (e = window.event, e = e === void 0 ? 16 : gu(e.type)), e);
  }
  function ft(e, t, n, r) {
    if (50 < gr) throw gr = 0, yi = null, Error(f(185));
    Kn(e, n, r), ((G & 2) === 0 || e !== ge) && (e === ge && ((G & 2) === 0 && (yl |= n), ve === 4 && Wt(e, Ce)), $e(e, r), n === 1 && G === 0 && (t.mode & 1) === 0 && (In = de() + 500, qr && Ft()));
  }
  function $e(e, t) {
    var n = e.callbackNode;
    Sc(e, t);
    var r = Rr(e, e === ge ? Ce : 0);
    if (r === 0) n !== null && iu(n), e.callbackNode = null, e.callbackPriority = 0;
    else if (t = r & -r, e.callbackPriority !== t) {
      if (n != null && iu(n), t === 1) e.tag === 0 ? Sf(ga.bind(null, e)) : rs(ga.bind(null, e)), yf(function() {
        (G & 6) === 0 && Ft();
      }), n = null;
      else {
        switch (cu(r)) {
          case 1:
            n = Xl;
            break;
          case 4:
            n = uu;
            break;
          case 16:
            n = Pr;
            break;
          case 536870912:
            n = su;
            break;
          default:
            n = Pr;
        }
        n = Na(n, ya.bind(null, e));
      }
      e.callbackPriority = t, e.callbackNode = n;
    }
  }
  function ya(e, t) {
    if (Sl = -1, El = 0, (G & 6) !== 0) throw Error(f(327));
    var n = e.callbackNode;
    if (jn() && e.callbackNode !== n) return null;
    var r = Rr(e, e === ge ? Ce : 0);
    if (r === 0) return null;
    if ((r & 30) !== 0 || (r & e.expiredLanes) !== 0 || t) t = xl(e, r);
    else {
      t = r;
      var l = G;
      G |= 2;
      var o = ka();
      (ge !== e || Ce !== t) && (Pt = null, In = de() + 500, on(e, t));
      do
        try {
          Kf();
          break;
        } catch (u) {
          wa(e, u);
        }
      while (!0);
      Mo(), vl.current = o, G = l, me !== null ? t = 0 : (ge = null, Ce = 0, t = ve);
    }
    if (t !== 0) {
      if (t === 2 && (l = ql(e), l !== 0 && (r = l, t = gi(e, l))), t === 1) throw n = vr, on(e, 0), Wt(e, r), $e(e, de()), n;
      if (t === 6) Wt(e, r);
      else {
        if (l = e.current.alternate, (r & 30) === 0 && !$f(l) && (t = xl(e, r), t === 2 && (o = ql(e), o !== 0 && (r = o, t = gi(e, o))), t === 1)) throw n = vr, on(e, 0), Wt(e, r), $e(e, de()), n;
        switch (e.finishedWork = l, e.finishedLanes = r, t) {
          case 0:
          case 1:
            throw Error(f(345));
          case 2:
            un(e, Ue, Pt);
            break;
          case 3:
            if (Wt(e, r), (r & 130023424) === r && (t = hi + 500 - de(), 10 < t)) {
              if (Rr(e, 0) !== 0) break;
              if (l = e.suspendedLanes, (l & r) !== r) {
                je(), e.pingedLanes |= e.suspendedLanes & l;
                break;
              }
              e.timeoutHandle = Co(un.bind(null, e, Ue, Pt), t);
              break;
            }
            un(e, Ue, Pt);
            break;
          case 4:
            if (Wt(e, r), (r & 4194240) === r) break;
            for (t = e.eventTimes, l = -1; 0 < r; ) {
              var i = 31 - ot(r);
              o = 1 << i, i = t[i], i > l && (l = i), r &= ~o;
            }
            if (r = l, r = de() - r, r = (120 > r ? 120 : 480 > r ? 480 : 1080 > r ? 1080 : 1920 > r ? 1920 : 3e3 > r ? 3e3 : 4320 > r ? 4320 : 1960 * Uf(r / 1960)) - r, 10 < r) {
              e.timeoutHandle = Co(un.bind(null, e, Ue, Pt), r);
              break;
            }
            un(e, Ue, Pt);
            break;
          case 5:
            un(e, Ue, Pt);
            break;
          default:
            throw Error(f(329));
        }
      }
    }
    return $e(e, de()), e.callbackNode === n ? ya.bind(null, e) : null;
  }
  function gi(e, t) {
    var n = yr;
    return e.current.memoizedState.isDehydrated && (on(e, t).flags |= 256), e = xl(e, t), e !== 2 && (t = Ue, Ue = n, t !== null && wi(t)), e;
  }
  function wi(e) {
    Ue === null ? Ue = e : Ue.push.apply(Ue, e);
  }
  function $f(e) {
    for (var t = e; ; ) {
      if (t.flags & 16384) {
        var n = t.updateQueue;
        if (n !== null && (n = n.stores, n !== null)) for (var r = 0; r < n.length; r++) {
          var l = n[r], o = l.getSnapshot;
          l = l.value;
          try {
            if (!it(o(), l)) return !1;
          } catch {
            return !1;
          }
        }
      }
      if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
      else {
        if (t === e) break;
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === e) return !0;
          t = t.return;
        }
        t.sibling.return = t.return, t = t.sibling;
      }
    }
    return !0;
  }
  function Wt(e, t) {
    for (t &= ~mi, t &= ~yl, e.suspendedLanes |= t, e.pingedLanes &= ~t, e = e.expirationTimes; 0 < t; ) {
      var n = 31 - ot(t), r = 1 << n;
      e[n] = -1, t &= ~r;
    }
  }
  function ga(e) {
    if ((G & 6) !== 0) throw Error(f(327));
    jn();
    var t = Rr(e, 0);
    if ((t & 1) === 0) return $e(e, de()), null;
    var n = xl(e, t);
    if (e.tag !== 0 && n === 2) {
      var r = ql(e);
      r !== 0 && (t = r, n = gi(e, r));
    }
    if (n === 1) throw n = vr, on(e, 0), Wt(e, t), $e(e, de()), n;
    if (n === 6) throw Error(f(345));
    return e.finishedWork = e.current.alternate, e.finishedLanes = t, un(e, Ue, Pt), $e(e, de()), null;
  }
  function ki(e, t) {
    var n = G;
    G |= 1;
    try {
      return e(t);
    } finally {
      G = n, G === 0 && (In = de() + 500, qr && Ft());
    }
  }
  function ln(e) {
    Vt !== null && Vt.tag === 0 && (G & 6) === 0 && jn();
    var t = G;
    G |= 1;
    var n = tt.transition, r = ee;
    try {
      if (tt.transition = null, ee = 1, e) return e();
    } finally {
      ee = r, tt.transition = n, G = t, (G & 6) === 0 && Ft();
    }
  }
  function Si() {
    Ge = Rn.current, oe(Rn);
  }
  function on(e, t) {
    e.finishedWork = null, e.finishedLanes = 0;
    var n = e.timeoutHandle;
    if (n !== -1 && (e.timeoutHandle = -1, vf(n)), me !== null) for (n = me.return; n !== null; ) {
      var r = n;
      switch (To(r), r.tag) {
        case 1:
          r = r.type.childContextTypes, r != null && Gr();
          break;
        case 3:
          Ln(), oe(Ae), oe(Pe), Vo();
          break;
        case 5:
          Ho(r);
          break;
        case 4:
          Ln();
          break;
        case 13:
          oe(se);
          break;
        case 19:
          oe(se);
          break;
        case 10:
          Ao(r.type._context);
          break;
        case 22:
        case 23:
          Si();
      }
      n = n.return;
    }
    if (ge = e, me = e = Qt(e.current, null), Ce = Ge = t, ve = 0, vr = null, mi = yl = rn = 0, Ue = yr = null, en !== null) {
      for (t = 0; t < en.length; t++) if (n = en[t], r = n.interleaved, r !== null) {
        n.interleaved = null;
        var l = r.next, o = n.pending;
        if (o !== null) {
          var i = o.next;
          o.next = l, r.next = i;
        }
        n.pending = r;
      }
      en = null;
    }
    return e;
  }
  function wa(e, t) {
    do {
      var n = me;
      try {
        if (Mo(), il.current = cl, ul) {
          for (var r = ae.memoizedState; r !== null; ) {
            var l = r.queue;
            l !== null && (l.pending = null), r = r.next;
          }
          ul = !1;
        }
        if (nn = 0, ye = he = ae = null, cr = !1, fr = 0, pi.current = null, n === null || n.return === null) {
          ve = 1, vr = t, me = null;
          break;
        }
        e: {
          var o = e, i = n.return, u = n, s = t;
          if (t = Ce, u.flags |= 32768, s !== null && typeof s == "object" && typeof s.then == "function") {
            var h = s, w = u, k = w.tag;
            if ((w.mode & 1) === 0 && (k === 0 || k === 11 || k === 15)) {
              var v = w.alternate;
              v ? (w.updateQueue = v.updateQueue, w.memoizedState = v.memoizedState, w.lanes = v.lanes) : (w.updateQueue = null, w.memoizedState = null);
            }
            var _ = Bs(i);
            if (_ !== null) {
              _.flags &= -257, Ws(_, i, u, o, t), _.mode & 1 && Vs(o, h, t), t = _, s = h;
              var z = t.updateQueue;
              if (z === null) {
                var R = /* @__PURE__ */ new Set();
                R.add(s), t.updateQueue = R;
              } else z.add(s);
              break e;
            } else {
              if ((t & 1) === 0) {
                Vs(o, h, t), Ei();
                break e;
              }
              s = Error(f(426));
            }
          } else if (ue && u.mode & 1) {
            var pe = Bs(i);
            if (pe !== null) {
              (pe.flags & 65536) === 0 && (pe.flags |= 256), Ws(pe, i, u, o, t), jo(zn(s, u));
              break e;
            }
          }
          o = s = zn(s, u), ve !== 4 && (ve = 2), yr === null ? yr = [o] : yr.push(o), o = i;
          do {
            switch (o.tag) {
              case 3:
                o.flags |= 65536, t &= -t, o.lanes |= t;
                var p = Hs(o, s, t);
                ms(o, p);
                break e;
              case 1:
                u = s;
                var c = o.type, m = o.stateNode;
                if ((o.flags & 128) === 0 && (typeof c.getDerivedStateFromError == "function" || m !== null && typeof m.componentDidCatch == "function" && (Kt === null || !Kt.has(m)))) {
                  o.flags |= 65536, t &= -t, o.lanes |= t;
                  var S = Ks(o, u, t);
                  ms(o, S);
                  break e;
                }
            }
            o = o.return;
          } while (o !== null);
        }
        Ea(n);
      } catch (I) {
        t = I, me === n && n !== null && (me = n = n.return);
        continue;
      }
      break;
    } while (!0);
  }
  function ka() {
    var e = vl.current;
    return vl.current = cl, e === null ? cl : e;
  }
  function Ei() {
    (ve === 0 || ve === 3 || ve === 2) && (ve = 4), ge === null || (rn & 268435455) === 0 && (yl & 268435455) === 0 || Wt(ge, Ce);
  }
  function xl(e, t) {
    var n = G;
    G |= 2;
    var r = ka();
    (ge !== e || Ce !== t) && (Pt = null, on(e, t));
    do
      try {
        Hf();
        break;
      } catch (l) {
        wa(e, l);
      }
    while (!0);
    if (Mo(), G = n, vl.current = r, me !== null) throw Error(f(261));
    return ge = null, Ce = 0, ve;
  }
  function Hf() {
    for (; me !== null; ) Sa(me);
  }
  function Kf() {
    for (; me !== null && !dc(); ) Sa(me);
  }
  function Sa(e) {
    var t = _a(e.alternate, e, Ge);
    e.memoizedProps = e.pendingProps, t === null ? Ea(e) : me = t, pi.current = null;
  }
  function Ea(e) {
    var t = e;
    do {
      var n = t.alternate;
      if (e = t.return, (t.flags & 32768) === 0) {
        if (n = Of(n, t, Ge), n !== null) {
          me = n;
          return;
        }
      } else {
        if (n = Mf(n, t), n !== null) {
          n.flags &= 32767, me = n;
          return;
        }
        if (e !== null) e.flags |= 32768, e.subtreeFlags = 0, e.deletions = null;
        else {
          ve = 6, me = null;
          return;
        }
      }
      if (t = t.sibling, t !== null) {
        me = t;
        return;
      }
      me = t = e;
    } while (t !== null);
    ve === 0 && (ve = 5);
  }
  function un(e, t, n) {
    var r = ee, l = tt.transition;
    try {
      tt.transition = null, ee = 1, Vf(e, t, n, r);
    } finally {
      tt.transition = l, ee = r;
    }
    return null;
  }
  function Vf(e, t, n, r) {
    do
      jn();
    while (Vt !== null);
    if ((G & 6) !== 0) throw Error(f(327));
    n = e.finishedWork;
    var l = e.finishedLanes;
    if (n === null) return null;
    if (e.finishedWork = null, e.finishedLanes = 0, n === e.current) throw Error(f(177));
    e.callbackNode = null, e.callbackPriority = 0;
    var o = n.lanes | n.childLanes;
    if (Ec(e, o), e === ge && (me = ge = null, Ce = 0), (n.subtreeFlags & 2064) === 0 && (n.flags & 2064) === 0 || wl || (wl = !0, Na(Pr, function() {
      return jn(), null;
    })), o = (n.flags & 15990) !== 0, (n.subtreeFlags & 15990) !== 0 || o) {
      o = tt.transition, tt.transition = null;
      var i = ee;
      ee = 1;
      var u = G;
      G |= 4, pi.current = null, Df(e, n), da(n, e), af(Eo), Or = !!So, Eo = So = null, e.current = n, Ff(n), pc(), G = u, ee = i, tt.transition = o;
    } else e.current = n;
    if (wl && (wl = !1, Vt = e, kl = l), o = e.pendingLanes, o === 0 && (Kt = null), vc(n.stateNode), $e(e, de()), t !== null) for (r = e.onRecoverableError, n = 0; n < t.length; n++) l = t[n], r(l.value, { componentStack: l.stack, digest: l.digest });
    if (gl) throw gl = !1, e = vi, vi = null, e;
    return (kl & 1) !== 0 && e.tag !== 0 && jn(), o = e.pendingLanes, (o & 1) !== 0 ? e === yi ? gr++ : (gr = 0, yi = e) : gr = 0, Ft(), null;
  }
  function jn() {
    if (Vt !== null) {
      var e = cu(kl), t = tt.transition, n = ee;
      try {
        if (tt.transition = null, ee = 16 > e ? 16 : e, Vt === null) var r = !1;
        else {
          if (e = Vt, Vt = null, kl = 0, (G & 6) !== 0) throw Error(f(331));
          var l = G;
          for (G |= 4, P = e.current; P !== null; ) {
            var o = P, i = o.child;
            if ((P.flags & 16) !== 0) {
              var u = o.deletions;
              if (u !== null) {
                for (var s = 0; s < u.length; s++) {
                  var h = u[s];
                  for (P = h; P !== null; ) {
                    var w = P;
                    switch (w.tag) {
                      case 0:
                      case 11:
                      case 15:
                        hr(8, w, o);
                    }
                    var k = w.child;
                    if (k !== null) k.return = w, P = k;
                    else for (; P !== null; ) {
                      w = P;
                      var v = w.sibling, _ = w.return;
                      if (ua(w), w === h) {
                        P = null;
                        break;
                      }
                      if (v !== null) {
                        v.return = _, P = v;
                        break;
                      }
                      P = _;
                    }
                  }
                }
                var z = o.alternate;
                if (z !== null) {
                  var R = z.child;
                  if (R !== null) {
                    z.child = null;
                    do {
                      var pe = R.sibling;
                      R.sibling = null, R = pe;
                    } while (R !== null);
                  }
                }
                P = o;
              }
            }
            if ((o.subtreeFlags & 2064) !== 0 && i !== null) i.return = o, P = i;
            else e: for (; P !== null; ) {
              if (o = P, (o.flags & 2048) !== 0) switch (o.tag) {
                case 0:
                case 11:
                case 15:
                  hr(9, o, o.return);
              }
              var p = o.sibling;
              if (p !== null) {
                p.return = o.return, P = p;
                break e;
              }
              P = o.return;
            }
          }
          var c = e.current;
          for (P = c; P !== null; ) {
            i = P;
            var m = i.child;
            if ((i.subtreeFlags & 2064) !== 0 && m !== null) m.return = i, P = m;
            else e: for (i = c; P !== null; ) {
              if (u = P, (u.flags & 2048) !== 0) try {
                switch (u.tag) {
                  case 0:
                  case 11:
                  case 15:
                    hl(9, u);
                }
              } catch (I) {
                fe(u, u.return, I);
              }
              if (u === i) {
                P = null;
                break e;
              }
              var S = u.sibling;
              if (S !== null) {
                S.return = u.return, P = S;
                break e;
              }
              P = u.return;
            }
          }
          if (G = l, Ft(), mt && typeof mt.onPostCommitFiberRoot == "function") try {
            mt.onPostCommitFiberRoot(Lr, e);
          } catch {
          }
          r = !0;
        }
        return r;
      } finally {
        ee = n, tt.transition = t;
      }
    }
    return !1;
  }
  function xa(e, t, n) {
    t = zn(n, t), t = Hs(e, t, 1), e = $t(e, t, 1), t = je(), e !== null && (Kn(e, 1, t), $e(e, t));
  }
  function fe(e, t, n) {
    if (e.tag === 3) xa(e, e, n);
    else for (; t !== null; ) {
      if (t.tag === 3) {
        xa(t, e, n);
        break;
      } else if (t.tag === 1) {
        var r = t.stateNode;
        if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (Kt === null || !Kt.has(r))) {
          e = zn(n, e), e = Ks(t, e, 1), t = $t(t, e, 1), e = je(), t !== null && (Kn(t, 1, e), $e(t, e));
          break;
        }
      }
      t = t.return;
    }
  }
  function Bf(e, t, n) {
    var r = e.pingCache;
    r !== null && r.delete(t), t = je(), e.pingedLanes |= e.suspendedLanes & n, ge === e && (Ce & n) === n && (ve === 4 || ve === 3 && (Ce & 130023424) === Ce && 500 > de() - hi ? on(e, 0) : mi |= n), $e(e, t);
  }
  function Ca(e, t) {
    t === 0 && ((e.mode & 1) === 0 ? t = 1 : (t = Tr, Tr <<= 1, (Tr & 130023424) === 0 && (Tr = 4194304)));
    var n = je();
    e = Ct(e, t), e !== null && (Kn(e, t, n), $e(e, n));
  }
  function Wf(e) {
    var t = e.memoizedState, n = 0;
    t !== null && (n = t.retryLane), Ca(e, n);
  }
  function Qf(e, t) {
    var n = 0;
    switch (e.tag) {
      case 13:
        var r = e.stateNode, l = e.memoizedState;
        l !== null && (n = l.retryLane);
        break;
      case 19:
        r = e.stateNode;
        break;
      default:
        throw Error(f(314));
    }
    r !== null && r.delete(t), Ca(e, n);
  }
  var _a;
  _a = function(e, t, n) {
    if (e !== null) if (e.memoizedProps !== t.pendingProps || Ae.current) Fe = !0;
    else {
      if ((e.lanes & n) === 0 && (t.flags & 128) === 0) return Fe = !1, jf(e, t, n);
      Fe = (e.flags & 131072) !== 0;
    }
    else Fe = !1, ue && (t.flags & 1048576) !== 0 && ls(t, Jr, t.index);
    switch (t.lanes = 0, t.tag) {
      case 2:
        var r = t.type;
        pl(e, t), e = t.pendingProps;
        var l = Sn(t, Pe.current);
        Pn(t, n), l = Qo(null, t, r, e, l, n);
        var o = Yo();
        return t.flags |= 1, typeof l == "object" && l !== null && typeof l.render == "function" && l.$$typeof === void 0 ? (t.tag = 1, t.memoizedState = null, t.updateQueue = null, De(r) ? (o = !0, Xr(t)) : o = !1, t.memoizedState = l.state !== null && l.state !== void 0 ? l.state : null, Uo(t), l.updater = fl, t.stateNode = l, l._reactInternals = t, bo(t, r, e, n), t = ri(null, t, r, !0, o, n)) : (t.tag = 0, ue && o && zo(t), Ie(null, t, l, n), t = t.child), t;
      case 16:
        r = t.elementType;
        e: {
          switch (pl(e, t), e = t.pendingProps, l = r._init, r = l(r._payload), t.type = r, l = t.tag = Gf(r), e = st(r, e), l) {
            case 0:
              t = ni(null, t, r, e, n);
              break e;
            case 1:
              t = Zs(null, t, r, e, n);
              break e;
            case 11:
              t = Qs(null, t, r, e, n);
              break e;
            case 14:
              t = Ys(null, t, r, st(r.type, e), n);
              break e;
          }
          throw Error(f(
            306,
            r,
            ""
          ));
        }
        return t;
      case 0:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : st(r, l), ni(e, t, r, l, n);
      case 1:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : st(r, l), Zs(e, t, r, l, n);
      case 3:
        e: {
          if (Js(t), e === null) throw Error(f(387));
          r = t.pendingProps, o = t.memoizedState, l = o.element, ps(e, t), ll(t, r, null, n);
          var i = t.memoizedState;
          if (r = i.element, o.isDehydrated) if (o = { element: r, isDehydrated: !1, cache: i.cache, pendingSuspenseBoundaries: i.pendingSuspenseBoundaries, transitions: i.transitions }, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
            l = zn(Error(f(423)), t), t = bs(e, t, r, n, l);
            break e;
          } else if (r !== l) {
            l = zn(Error(f(424)), t), t = bs(e, t, r, n, l);
            break e;
          } else for (Ye = Mt(t.stateNode.containerInfo.firstChild), Qe = t, ue = !0, ut = null, n = fs(t, null, r, n), t.child = n; n; ) n.flags = n.flags & -3 | 4096, n = n.sibling;
          else {
            if (Cn(), r === l) {
              t = Nt(e, t, n);
              break e;
            }
            Ie(e, t, r, n);
          }
          t = t.child;
        }
        return t;
      case 5:
        return vs(t), e === null && Io(t), r = t.type, l = t.pendingProps, o = e !== null ? e.memoizedProps : null, i = l.children, xo(r, l) ? i = null : o !== null && xo(r, o) && (t.flags |= 32), qs(e, t), Ie(e, t, i, n), t.child;
      case 6:
        return e === null && Io(t), null;
      case 13:
        return ea(e, t, n);
      case 4:
        return $o(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = _n(t, null, r, n) : Ie(e, t, r, n), t.child;
      case 11:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : st(r, l), Qs(e, t, r, l, n);
      case 7:
        return Ie(e, t, t.pendingProps, n), t.child;
      case 8:
        return Ie(e, t, t.pendingProps.children, n), t.child;
      case 12:
        return Ie(e, t, t.pendingProps.children, n), t.child;
      case 10:
        e: {
          if (r = t.type._context, l = t.pendingProps, o = t.memoizedProps, i = l.value, re(tl, r._currentValue), r._currentValue = i, o !== null) if (it(o.value, i)) {
            if (o.children === l.children && !Ae.current) {
              t = Nt(e, t, n);
              break e;
            }
          } else for (o = t.child, o !== null && (o.return = t); o !== null; ) {
            var u = o.dependencies;
            if (u !== null) {
              i = o.child;
              for (var s = u.firstContext; s !== null; ) {
                if (s.context === r) {
                  if (o.tag === 1) {
                    s = _t(-1, n & -n), s.tag = 2;
                    var h = o.updateQueue;
                    if (h !== null) {
                      h = h.shared;
                      var w = h.pending;
                      w === null ? s.next = s : (s.next = w.next, w.next = s), h.pending = s;
                    }
                  }
                  o.lanes |= n, s = o.alternate, s !== null && (s.lanes |= n), Do(
                    o.return,
                    n,
                    t
                  ), u.lanes |= n;
                  break;
                }
                s = s.next;
              }
            } else if (o.tag === 10) i = o.type === t.type ? null : o.child;
            else if (o.tag === 18) {
              if (i = o.return, i === null) throw Error(f(341));
              i.lanes |= n, u = i.alternate, u !== null && (u.lanes |= n), Do(i, n, t), i = o.sibling;
            } else i = o.child;
            if (i !== null) i.return = o;
            else for (i = o; i !== null; ) {
              if (i === t) {
                i = null;
                break;
              }
              if (o = i.sibling, o !== null) {
                o.return = i.return, i = o;
                break;
              }
              i = i.return;
            }
            o = i;
          }
          Ie(e, t, l.children, n), t = t.child;
        }
        return t;
      case 9:
        return l = t.type, r = t.pendingProps.children, Pn(t, n), l = be(l), r = r(l), t.flags |= 1, Ie(e, t, r, n), t.child;
      case 14:
        return r = t.type, l = st(r, t.pendingProps), l = st(r.type, l), Ys(e, t, r, l, n);
      case 15:
        return Gs(e, t, t.type, t.pendingProps, n);
      case 17:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : st(r, l), pl(e, t), t.tag = 1, De(r) ? (e = !0, Xr(t)) : e = !1, Pn(t, n), Us(t, r, l), bo(t, r, l, n), ri(null, t, r, !0, e, n);
      case 19:
        return na(e, t, n);
      case 22:
        return Xs(e, t, n);
    }
    throw Error(f(156, t.tag));
  };
  function Na(e, t) {
    return ou(e, t);
  }
  function Yf(e, t, n, r) {
    this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function nt(e, t, n, r) {
    return new Yf(e, t, n, r);
  }
  function xi(e) {
    return e = e.prototype, !(!e || !e.isReactComponent);
  }
  function Gf(e) {
    if (typeof e == "function") return xi(e) ? 1 : 0;
    if (e != null) {
      if (e = e.$$typeof, e === dt) return 11;
      if (e === pt) return 14;
    }
    return 2;
  }
  function Qt(e, t) {
    var n = e.alternate;
    return n === null ? (n = nt(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 14680064, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n;
  }
  function Cl(e, t, n, r, l, o) {
    var i = 2;
    if (r = e, typeof e == "function") xi(e) && (i = 1);
    else if (typeof e == "string") i = 5;
    else e: switch (e) {
      case Oe:
        return sn(n.children, l, o, t);
      case qe:
        i = 8, l |= 8;
        break;
      case Lt:
        return e = nt(12, n, t, l | 2), e.elementType = Lt, e.lanes = o, e;
      case Ve:
        return e = nt(13, n, t, l), e.elementType = Ve, e.lanes = o, e;
      case lt:
        return e = nt(19, n, t, l), e.elementType = lt, e.lanes = o, e;
      case ce:
        return _l(n, l, o, t);
      default:
        if (typeof e == "object" && e !== null) switch (e.$$typeof) {
          case wt:
            i = 10;
            break e;
          case Gt:
            i = 9;
            break e;
          case dt:
            i = 11;
            break e;
          case pt:
            i = 14;
            break e;
          case Me:
            i = 16, r = null;
            break e;
        }
        throw Error(f(130, e == null ? e : typeof e, ""));
    }
    return t = nt(i, n, t, l), t.elementType = e, t.type = r, t.lanes = o, t;
  }
  function sn(e, t, n, r) {
    return e = nt(7, e, r, t), e.lanes = n, e;
  }
  function _l(e, t, n, r) {
    return e = nt(22, e, r, t), e.elementType = ce, e.lanes = n, e.stateNode = { isHidden: !1 }, e;
  }
  function Ci(e, t, n) {
    return e = nt(6, e, null, t), e.lanes = n, e;
  }
  function _i(e, t, n) {
    return t = nt(4, e.children !== null ? e.children : [], e.key, t), t.lanes = n, t.stateNode = { containerInfo: e.containerInfo, pendingChildren: null, implementation: e.implementation }, t;
  }
  function Xf(e, t, n, r, l) {
    this.tag = t, this.containerInfo = e, this.finishedWork = this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.pendingContext = this.context = null, this.callbackPriority = 0, this.eventTimes = Zl(0), this.expirationTimes = Zl(-1), this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = Zl(0), this.identifierPrefix = r, this.onRecoverableError = l, this.mutableSourceEagerHydrationData = null;
  }
  function Ni(e, t, n, r, l, o, i, u, s) {
    return e = new Xf(e, t, n, u, s), t === 1 ? (t = 1, o === !0 && (t |= 8)) : t = 0, o = nt(3, null, null, t), e.current = o, o.stateNode = e, o.memoizedState = { element: r, isDehydrated: n, cache: null, transitions: null, pendingSuspenseBoundaries: null }, Uo(o), e;
  }
  function qf(e, t, n) {
    var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return { $$typeof: Re, key: r == null ? null : "" + r, children: e, containerInfo: t, implementation: n };
  }
  function Pa(e) {
    if (!e) return Dt;
    e = e._reactInternals;
    e: {
      if (Xt(e) !== e || e.tag !== 1) throw Error(f(170));
      var t = e;
      do {
        switch (t.tag) {
          case 3:
            t = t.stateNode.context;
            break e;
          case 1:
            if (De(t.type)) {
              t = t.stateNode.__reactInternalMemoizedMergedChildContext;
              break e;
            }
        }
        t = t.return;
      } while (t !== null);
      throw Error(f(171));
    }
    if (e.tag === 1) {
      var n = e.type;
      if (De(n)) return ts(e, n, t);
    }
    return t;
  }
  function La(e, t, n, r, l, o, i, u, s) {
    return e = Ni(n, r, !0, e, l, o, i, u, s), e.context = Pa(null), n = e.current, r = je(), l = Bt(n), o = _t(r, l), o.callback = t ?? null, $t(n, o, l), e.current.lanes = l, Kn(e, l, r), $e(e, r), e;
  }
  function Nl(e, t, n, r) {
    var l = t.current, o = je(), i = Bt(l);
    return n = Pa(n), t.context === null ? t.context = n : t.pendingContext = n, t = _t(o, i), t.payload = { element: e }, r = r === void 0 ? null : r, r !== null && (t.callback = r), e = $t(l, t, i), e !== null && (ft(e, l, i, o), rl(e, l, i)), i;
  }
  function Pl(e) {
    if (e = e.current, !e.child) return null;
    switch (e.child.tag) {
      case 5:
        return e.child.stateNode;
      default:
        return e.child.stateNode;
    }
  }
  function za(e, t) {
    if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
      var n = e.retryLane;
      e.retryLane = n !== 0 && n < t ? n : t;
    }
  }
  function Pi(e, t) {
    za(e, t), (e = e.alternate) && za(e, t);
  }
  function Zf() {
    return null;
  }
  var Ta = typeof reportError == "function" ? reportError : function(e) {
    console.error(e);
  };
  function Li(e) {
    this._internalRoot = e;
  }
  Ll.prototype.render = Li.prototype.render = function(e) {
    var t = this._internalRoot;
    if (t === null) throw Error(f(409));
    Nl(e, t, null, null);
  }, Ll.prototype.unmount = Li.prototype.unmount = function() {
    var e = this._internalRoot;
    if (e !== null) {
      this._internalRoot = null;
      var t = e.containerInfo;
      ln(function() {
        Nl(null, e, null, null);
      }), t[kt] = null;
    }
  };
  function Ll(e) {
    this._internalRoot = e;
  }
  Ll.prototype.unstable_scheduleHydration = function(e) {
    if (e) {
      var t = pu();
      e = { blockedOn: null, target: e, priority: t };
      for (var n = 0; n < It.length && t !== 0 && t < It[n].priority; n++) ;
      It.splice(n, 0, e), n === 0 && vu(e);
    }
  };
  function zi(e) {
    return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
  }
  function zl(e) {
    return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11 && (e.nodeType !== 8 || e.nodeValue !== " react-mount-point-unstable "));
  }
  function Ra() {
  }
  function Jf(e, t, n, r, l) {
    if (l) {
      if (typeof r == "function") {
        var o = r;
        r = function() {
          var h = Pl(i);
          o.call(h);
        };
      }
      var i = La(t, r, e, 0, null, !1, !1, "", Ra);
      return e._reactRootContainer = i, e[kt] = i.current, nr(e.nodeType === 8 ? e.parentNode : e), ln(), i;
    }
    for (; l = e.lastChild; ) e.removeChild(l);
    if (typeof r == "function") {
      var u = r;
      r = function() {
        var h = Pl(s);
        u.call(h);
      };
    }
    var s = Ni(e, 0, !1, null, null, !1, !1, "", Ra);
    return e._reactRootContainer = s, e[kt] = s.current, nr(e.nodeType === 8 ? e.parentNode : e), ln(function() {
      Nl(t, s, n, r);
    }), s;
  }
  function Tl(e, t, n, r, l) {
    var o = n._reactRootContainer;
    if (o) {
      var i = o;
      if (typeof l == "function") {
        var u = l;
        l = function() {
          var s = Pl(i);
          u.call(s);
        };
      }
      Nl(t, i, e, l);
    } else i = Jf(n, t, e, l, r);
    return Pl(i);
  }
  fu = function(e) {
    switch (e.tag) {
      case 3:
        var t = e.stateNode;
        if (t.current.memoizedState.isDehydrated) {
          var n = Hn(t.pendingLanes);
          n !== 0 && (Jl(t, n | 1), $e(t, de()), (G & 6) === 0 && (In = de() + 500, Ft()));
        }
        break;
      case 13:
        ln(function() {
          var r = Ct(e, 1);
          if (r !== null) {
            var l = je();
            ft(r, e, 1, l);
          }
        }), Pi(e, 1);
    }
  }, bl = function(e) {
    if (e.tag === 13) {
      var t = Ct(e, 134217728);
      if (t !== null) {
        var n = je();
        ft(t, e, 134217728, n);
      }
      Pi(e, 134217728);
    }
  }, du = function(e) {
    if (e.tag === 13) {
      var t = Bt(e), n = Ct(e, t);
      if (n !== null) {
        var r = je();
        ft(n, e, t, r);
      }
      Pi(e, t);
    }
  }, pu = function() {
    return ee;
  }, mu = function(e, t) {
    var n = ee;
    try {
      return ee = e, t();
    } finally {
      ee = n;
    }
  }, Wl = function(e, t, n) {
    switch (t) {
      case "input":
        if (Dl(e, n), t = n.name, n.type === "radio" && t != null) {
          for (n = e; n.parentNode; ) n = n.parentNode;
          for (n = n.querySelectorAll("input[name=" + JSON.stringify("" + t) + '][type="radio"]'), t = 0; t < n.length; t++) {
            var r = n[t];
            if (r !== e && r.form === e.form) {
              var l = Yr(r);
              if (!l) throw Error(f(90));
              Fi(r), Dl(r, l);
            }
          }
        }
        break;
      case "textarea":
        Vi(e, n);
        break;
      case "select":
        t = n.value, t != null && an(e, !!n.multiple, t, !1);
    }
  }, Ji = ki, bi = ln;
  var bf = { usingClientEntryPoint: !1, Events: [or, wn, Yr, qi, Zi, ki] }, wr = { findFiberByHostInstance: qt, bundleType: 0, version: "18.3.1", rendererPackageName: "react-dom" }, ed = { bundleType: wr.bundleType, version: wr.version, rendererPackageName: wr.rendererPackageName, rendererConfig: wr.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setErrorHandler: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: Ne.ReactCurrentDispatcher, findHostInstanceByFiber: function(e) {
    return e = ru(e), e === null ? null : e.stateNode;
  }, findFiberByHostInstance: wr.findFiberByHostInstance || Zf, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null, reconcilerVersion: "18.3.1-next-f1338f8080-20240426" };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var Rl = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!Rl.isDisabled && Rl.supportsFiber) try {
      Lr = Rl.inject(ed), mt = Rl;
    } catch {
    }
  }
  return He.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = bf, He.createPortal = function(e, t) {
    var n = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!zi(t)) throw Error(f(200));
    return qf(e, t, null, n);
  }, He.createRoot = function(e, t) {
    if (!zi(e)) throw Error(f(299));
    var n = !1, r = "", l = Ta;
    return t != null && (t.unstable_strictMode === !0 && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onRecoverableError !== void 0 && (l = t.onRecoverableError)), t = Ni(e, 1, !1, null, null, n, !1, r, l), e[kt] = t.current, nr(e.nodeType === 8 ? e.parentNode : e), new Li(t);
  }, He.findDOMNode = function(e) {
    if (e == null) return null;
    if (e.nodeType === 1) return e;
    var t = e._reactInternals;
    if (t === void 0)
      throw typeof e.render == "function" ? Error(f(188)) : (e = Object.keys(e).join(","), Error(f(268, e)));
    return e = ru(t), e = e === null ? null : e.stateNode, e;
  }, He.flushSync = function(e) {
    return ln(e);
  }, He.hydrate = function(e, t, n) {
    if (!zl(t)) throw Error(f(200));
    return Tl(null, e, t, !0, n);
  }, He.hydrateRoot = function(e, t, n) {
    if (!zi(e)) throw Error(f(405));
    var r = n != null && n.hydratedSources || null, l = !1, o = "", i = Ta;
    if (n != null && (n.unstable_strictMode === !0 && (l = !0), n.identifierPrefix !== void 0 && (o = n.identifierPrefix), n.onRecoverableError !== void 0 && (i = n.onRecoverableError)), t = La(t, null, e, 1, n ?? null, l, !1, o, i), e[kt] = t.current, nr(e), r) for (e = 0; e < r.length; e++) n = r[e], l = n._getVersion, l = l(n._source), t.mutableSourceEagerHydrationData == null ? t.mutableSourceEagerHydrationData = [n, l] : t.mutableSourceEagerHydrationData.push(
      n,
      l
    );
    return new Ll(t);
  }, He.render = function(e, t, n) {
    if (!zl(t)) throw Error(f(200));
    return Tl(null, e, t, !1, n);
  }, He.unmountComponentAtNode = function(e) {
    if (!zl(e)) throw Error(f(40));
    return e._reactRootContainer ? (ln(function() {
      Tl(null, null, e, !1, function() {
        e._reactRootContainer = null, e[kt] = null;
      });
    }), !0) : !1;
  }, He.unstable_batchedUpdates = ki, He.unstable_renderSubtreeIntoContainer = function(e, t, n, r) {
    if (!zl(n)) throw Error(f(200));
    if (e == null || e._reactInternals === void 0) throw Error(f(38));
    return Tl(e, t, n, !1, r);
  }, He.version = "18.3.1-next-f1338f8080-20240426", He;
}
var $a;
function hd() {
  if ($a) return Ii.exports;
  $a = 1;
  function a() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(a);
      } catch (y) {
        console.error(y);
      }
  }
  return a(), Ii.exports = md(), Ii.exports;
}
var Ha;
function vd() {
  if (Ha) return Il;
  Ha = 1;
  var a = hd();
  return Il.createRoot = a.createRoot, Il.hydrateRoot = a.hydrateRoot, Il;
}
var yd = vd();
function Ka(a) {
  return /^[\x21-\x7e]{20,}$/.test(a.trim());
}
function Sr({ apiKeys: a }) {
  return [...new Set(a.map((y) => y.trim()).filter((y) => y.length > 0))];
}
function Di(a) {
  return a.providers.flatMap((y) => {
    const { provider: f } = y;
    if (Xe[f].noKey)
      return [{ provider: f, key: null, isUsable: !0 }];
    const N = Sr(y);
    return N.length === 0 ? [{ provider: f, key: null, isUsable: !1 }] : N.map((j) => ({ provider: f, key: j, isUsable: !0 }));
  });
}
function Ol(a, y, f) {
  return { ...a, providers: a.providers.map((N) => N.provider === y ? { ...N, ...f } : N) };
}
function Va(a, y, f) {
  const { defaultModel: N, noKey: j } = Xe[y], T = a.providers.find((D) => D.provider === y), C = j ? [] : [.../* @__PURE__ */ new Set([...T ? Sr(T) : [], f.trim()])], F = T ? Ol(a, y, { apiKeys: C }) : { ...a, providers: [...a.providers, { provider: y, model: N, apiKeys: C }] };
  return j ? { ...F, ollamaUrl: f.trim() } : F;
}
function gd(a, { provider: y, key: f }) {
  const N = a.providers.find((T) => T.provider === y), j = N ? Sr(N).filter((T) => T !== f) : [];
  return f !== null && j.length > 0 ? Ol(a, y, { apiKeys: j }) : { ...a, providers: a.providers.filter((T) => T.provider !== y) };
}
function wd(a, { provider: y, key: f }) {
  const N = a.providers.findIndex((B) => B.provider === y), j = a.providers[N];
  if (!j)
    return a;
  const T = Sr(j), C = f === null ? 0 : T.indexOf(f);
  if (C > 0) {
    const B = T.filter((O) => O !== f);
    return Ol(a, y, {
      apiKeys: [...B.slice(0, C - 1), ...T.slice(C, C + 1), ...B.slice(C - 1)]
    });
  }
  const F = a.providers.slice(0, N), D = F.map((B) => Xe[B.provider].noKey === !0 || Sr(B).length > 0).lastIndexOf(!0);
  return D < 0 ? a : {
    ...a,
    providers: [...F.slice(0, D), j, ...F.slice(D), ...a.providers.slice(N + 1)]
  };
}
function Ba({ label: a, isOpenAtFirst: y = !1, children: f }) {
  const [N, j] = ke.useState(y);
  return E.jsxs("div", { className: "md-disclosure", children: [E.jsxs("button", { type: "button", className: "md-disclosure-btn", "aria-expanded": N, onClick: () => j(!N), children: [E.jsx("span", { children: a }), E.jsx("span", { className: "md-chevron", "aria-hidden": "true" })] }), N && E.jsx("div", { className: "md-disclosure-body", children: f })] });
}
const kd = ["he"], Sd = {
  en: {
    picker: {
      intro: "To turn the AI on you need a key: a personal code that an AI provider gives you.",
      addHeading: "Add a key",
      chooseStep: "Choose a provider",
      openSiteStep: "Open the site and create a key",
      pasteStep: "Paste it here",
      installStep: "Install Ollama on this computer",
      addressStep: "Its address",
      freeKey: "free key",
      noKey: "no key, computer only",
      add: "Add",
      added: (a) => `${a} was added.`,
      incompleteKey: "This doesn't look like a whole key. Copy all of it from the provider's site.",
      missingAddress: "Type the address Ollama runs at.",
      knownKey: "This key is already in the list.",
      severalHint: "You can add several keys, also from the same provider.",
      savedHeading: "Your keys",
      firstBadge: "first",
      backupBadge: "backup",
      missingKeyBadge: "key missing",
      moveUpLabel: (a) => `Move ${a} up`,
      removeLabel: (a) => `Remove ${a}`,
      fallbackHint: "If a key is busy or fails, the next one takes over by itself.",
      models: "Choose a model",
      favoriteWithoutKey: "No key? Use a free AI chat",
      favoriteSummary: (a) => `Favorite free chat: ${a}`,
      favoriteGroupAriaLabel: "Favorite free AI app",
      favoriteNone: "None",
      favoriteHint: "Just a saved preference. Picking one here never opens anything.",
      glossaryLinkText: "New to AI agents? What's a prompt, model, or API key?"
    },
    askExternally: {
      askButton: (a) => `Ask ${a}`,
      openedPrefix: (a) => `Opened ${a}`,
      openedWithQuestion: " with your question filled in",
      copiedToClipboard: " — also copied to your clipboard."
    },
    noProvider: {
      lead: "You haven't set up an AI provider yet.",
      openSettings: "Open AI settings",
      noFavoriteHint: "Or save a favorite free AI app in Settings to skip API keys entirely.",
      orDivider: "or"
    },
    conversationIntro: {
      text: "You're chatting with AI — replies can be wrong, so double-check anything important."
    }
  },
  fr: {
    picker: {
      intro: "Pour activer l'IA, il faut une clé : un code personnel fourni par un service d'IA.",
      addHeading: "Ajouter une clé",
      chooseStep: "Choisissez un fournisseur",
      openSiteStep: "Ouvrez le site et créez une clé",
      pasteStep: "Collez-la ici",
      installStep: "Installez Ollama sur cet ordinateur",
      addressStep: "Son adresse",
      freeKey: "clé gratuite",
      noKey: "sans clé, sur ordinateur",
      add: "Ajouter",
      added: (a) => `${a} : ajouté.`,
      incompleteKey: "Cela ne ressemble pas à une clé entière. Copiez-la en entier depuis le site du fournisseur.",
      missingAddress: "Indiquez l'adresse d'Ollama.",
      knownKey: "Cette clé est déjà dans la liste.",
      severalHint: "Vous pouvez ajouter plusieurs clés, même du même fournisseur.",
      savedHeading: "Vos clés",
      firstBadge: "première",
      backupBadge: "secours",
      missingKeyBadge: "clé manquante",
      moveUpLabel: (a) => `Monter ${a}`,
      removeLabel: (a) => `Supprimer ${a}`,
      fallbackHint: "Si une clé est saturée ou échoue, la suivante prend le relais automatiquement.",
      models: "Choisir un modèle",
      favoriteWithoutKey: "Pas de clé ? Utilisez un chat IA gratuit",
      favoriteSummary: (a) => `Chat gratuit favori : ${a}`,
      favoriteGroupAriaLabel: "Application IA gratuite favorite",
      favoriteNone: "Aucune",
      favoriteHint: "Juste une préférence enregistrée. En choisir une ici n'ouvre jamais rien.",
      glossaryLinkText: "Nouveau dans les agents IA ? Qu'est-ce qu'un prompt, un modèle ou une clé API ?"
    },
    askExternally: {
      askButton: (a) => `Demander à ${a}`,
      openedPrefix: (a) => `${a} ouvert`,
      openedWithQuestion: " avec votre question déjà remplie",
      copiedToClipboard: " — également copiée dans le presse-papiers."
    },
    noProvider: {
      lead: "Vous n'avez pas encore configuré de fournisseur IA.",
      openSettings: "Ouvrir les réglages IA",
      noFavoriteHint: "Ou enregistrez une application IA gratuite favorite dans les réglages pour éviter les clés API.",
      orDivider: "ou"
    },
    conversationIntro: {
      text: "Vous discutez avec une IA — les réponses peuvent être fausses, vérifiez tout ce qui compte."
    }
  },
  he: {
    picker: {
      intro: "כדי להפעיל את ה-AI צריך מפתח: קוד אישי ששירות AI נותן לך.",
      addHeading: "הוספת מפתח",
      chooseStep: "בוחרים שירות",
      openSiteStep: "פותחים את האתר ויוצרים מפתח",
      pasteStep: "מדביקים אותו כאן",
      installStep: "מתקינים את Ollama במחשב הזה",
      addressStep: "הכתובת שלו",
      freeKey: "יש חינם",
      noKey: "בלי מפתח, רק במחשב",
      add: "הוספה",
      added: (a) => `${a} נוסף לרשימה.`,
      incompleteKey: "זה לא נראה כמו מפתח שלם. מעתיקים את כולו מהאתר של השירות.",
      missingAddress: "כותבים את הכתובת של Ollama.",
      knownKey: "המפתח הזה כבר ברשימה.",
      severalHint: "אפשר להוסיף כמה מפתחות, גם כמה מאותו שירות.",
      savedHeading: "המפתחות שלך",
      firstBadge: "ראשון",
      backupBadge: "גיבוי",
      missingKeyBadge: "חסר מפתח",
      moveUpLabel: (a) => `להעלות את ${a}`,
      removeLabel: (a) => `למחוק את ${a}`,
      fallbackHint: "אם מפתח עמוס או נכשל, עוברים לבד לבא אחריו.",
      models: "בחירת מודל",
      favoriteWithoutKey: "אין לי מפתח, להמשיך עם צ'אט חינמי",
      favoriteSummary: (a) => `צ'אט חינמי מועדף: ${a}`,
      favoriteGroupAriaLabel: "אפליקציית AI חינמית מועדפת",
      favoriteNone: "ללא",
      favoriteHint: "רק העדפה שמורה. בחירה כאן לא פותחת שום דבר.",
      glossaryLinkText: "חדשים בעולם סוכני ה-AI? מה זה פרומפט, מודל או מפתח API?"
    },
    askExternally: {
      askButton: (a) => `שאלו את ${a}`,
      openedPrefix: (a) => `${a} נפתח`,
      openedWithQuestion: " עם השאלה שלכם כבר ממולאת",
      copiedToClipboard: " — היא גם הועתקה ללוח."
    },
    noProvider: {
      lead: "עדיין לא הגדרתם ספק AI.",
      openSettings: "פתיחת הגדרות AI",
      noFavoriteHint: "או שמרו אפליקציית AI חינמית מועדפת בהגדרות כדי לדלג לגמרי על מפתחות API.",
      orDivider: "או"
    },
    conversationIntro: {
      text: "אתם משוחחים עם AI — התשובות עלולות להיות שגויות, בדקו כל דבר חשוב בעצמכם."
    }
  }
};
function Ed(a) {
  return Sd[a];
}
function xd(a) {
  return kd.includes(a) ? "rtl" : "ltr";
}
const Mi = ["gemini", "groq", "anthropic", "openai", "ollama"], Cd = ["gemini", "groq"];
function _d({ config: a, onConfigChange: y, strings: f }) {
  const [N, j] = ke.useState(Mi[0]), [T, C] = ke.useState(""), [F, D] = ke.useState(null), B = ke.useRef(null), O = ke.useId(), K = Xe[N], H = (F == null ? void 0 : F.isError) ?? !1, Se = ke.useRef({ config: a, provider: N, value: T, onConfigChange: y });
  ke.useEffect(() => {
    Se.current = { config: a, provider: N, value: T, onConfigChange: y };
  }), ke.useEffect(() => () => {
    const Y = Se.current;
    Xe[Y.provider].noKey || !Ka(Y.value) || Y.onConfigChange(Va(Y.config, Y.provider, Y.value));
  }, []);
  function Ee(Y) {
    Xe[Y].noKey ? C(a.ollamaUrl) : K.noKey && C(""), j(Y), D(null);
  }
  function te(Y) {
    var _e;
    D({ text: Y, isError: !0 }), (_e = B.current) == null || _e.focus();
  }
  function J() {
    if (K.noKey ? !T.trim() : !Ka(T)) {
      te(K.noKey ? f.missingAddress : f.incompleteKey);
      return;
    }
    if (Di(a).some((Y) => Y.provider === N && Y.key === T.trim())) {
      te(f.knownKey);
      return;
    }
    y(Va(a, N, T)), K.noKey || C(""), D({ text: f.added(K.name), isError: !1 });
  }
  return E.jsxs("div", { className: "md-key-form", children: [E.jsxs("label", { className: "md-step", htmlFor: `${O}-provider`, children: ["1. ", f.chooseStep] }), E.jsx("select", { id: `${O}-provider`, className: "md-select", value: N, onChange: (Y) => {
    const _e = Mi.find((Ke) => Ke === Y.target.value);
    _e && Ee(_e);
  }, children: Mi.map((Y) => E.jsxs("option", { value: Y, children: [Xe[Y].name, Cd.includes(Y) ? ` (${f.freeKey})` : "", Xe[Y].noKey ? ` (${f.noKey})` : ""] }, Y)) }), E.jsxs("p", { className: "md-step", children: ["2.", " ", E.jsx("a", { className: "md-help-link", href: K.infoUrl, target: "_blank", rel: "noreferrer", children: K.noKey ? f.installStep : f.openSiteStep })] }), E.jsxs("label", { className: "md-step", htmlFor: `${O}-value`, children: ["3. ", K.noKey ? f.addressStep : f.pasteStep] }), E.jsx("input", { ref: B, id: `${O}-value`, className: "md-input", dir: "ltr", type: K.noKey ? "url" : "password", autoComplete: "off", spellCheck: !1, placeholder: K.placeholder, "aria-invalid": H, "aria-describedby": `${O}-message`, value: T, onChange: (Y) => {
    C(Y.target.value), D(null);
  }, onKeyDown: (Y) => {
    Y.key === "Enter" && J();
  } }), E.jsx("p", { id: `${O}-message`, role: "status", className: H ? "md-message md-message-error" : "md-message", children: F == null ? void 0 : F.text }), E.jsx("button", { type: "button", className: "md-add-btn", onClick: J, children: f.add })] });
}
const Wa = 4;
function Nd(a) {
  return a.length >= Wa * 3 ? `•••• ${a.slice(-Wa)}` : "••••";
}
function Pd({ config: a, onConfigChange: y, strings: f }) {
  const N = Di(a), j = N.filter((C) => C.isUsable);
  function T({ provider: C, key: F }) {
    return F !== null ? Nd(F) : Xe[C].noKey ? a.ollamaUrl : "";
  }
  return E.jsx("ol", { className: "md-key-list", children: N.map((C) => {
    const { name: F } = Xe[C.provider], D = T(C), B = D ? `${F} ${D}` : F, O = j.indexOf(C) + 1;
    return E.jsxs("li", { className: "md-key-row", children: [E.jsx("span", { className: O === 1 ? "md-key-place md-key-place-first" : "md-key-place", children: O || "–" }), E.jsxs("span", { className: "md-key-name", children: [E.jsx("span", { className: "md-provider-name", children: F }), D && E.jsx("bdi", { className: "md-key-detail", children: D })] }), !C.isUsable && E.jsx("span", { className: "md-badge md-badge-missing", children: f.missingKeyBadge }), j.length > 1 && O === 1 && E.jsx("span", { className: "md-badge md-badge-first", children: f.firstBadge }), O > 1 && E.jsx("span", { className: "md-badge", children: f.backupBadge }), E.jsxs("span", { className: "md-key-actions", children: [O > 1 && E.jsx("button", { type: "button", className: "md-icon-btn md-icon-btn-accent", "aria-label": f.moveUpLabel(B), onClick: () => y(wd(a, C)), children: E.jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: E.jsx("path", { d: "M12 19V5M6 11l6-6 6 6" }) }) }), E.jsx("button", { type: "button", className: "md-icon-btn md-remove-btn", "aria-label": f.removeLabel(B), onClick: () => y(gd(a, C)), children: E.jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: E.jsx("path", { d: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" }) }) })] })] }, `${C.provider}/${C.key ?? ""}`);
  }) });
}
const Ld = 600;
function zd({ credential: a, ollamaUrl: y, onChange: f }) {
  var K;
  const { provider: N, model: j } = a, T = ((K = a.apiKeys.find((H) => Ia(N, H))) == null ? void 0 : K.trim()) ?? "", C = Ia(N, T) ? `${N}|${T}|${y}` : null, [F, D] = ke.useState(null);
  ke.useEffect(() => {
    if (!C)
      return;
    const H = new AbortController(), Se = setTimeout(() => {
      nd({ provider: N, apiKey: T, ollamaUrl: y }, H.signal).then(
        (Ee) => {
          !H.signal.aborted && Ee.length > 0 && D({ source: C, models: Ee });
        },
        // Offline, or a key the provider refuses: the bundled shortlist stays usable.
        () => {
        }
      );
    }, Ld);
    return () => {
      clearTimeout(Se), H.abort();
    };
  }, [C, N, T, y]);
  const B = F && F.source === C ? F.models : rd(N), O = B.includes(j) ? B : [j, ...B];
  return E.jsx("select", { id: `md-model-${N}`, className: "md-select", value: j, onChange: (H) => f(H.target.value), children: O.map((H) => E.jsx("option", { value: H, children: H }, H)) });
}
const Td = "https://joka-7.github.io/ModelDispatcher/ai-glossary.html", Rd = Object.values(On);
function Id({ config: a, onConfigChange: y, externalChatFavorite: f, onExternalChatFavoriteChange: N, glossaryUrl: j = Td, locale: T = "en" }) {
  const C = Ed(T).picker, F = a.providers.length > 0, D = Di(a).filter(({ isUsable: O }) => O).length > 1, B = F || f ? C.favoriteSummary(f ? On[f].name : C.favoriteNone) : C.favoriteWithoutKey;
  return E.jsxs("div", { className: "md-picker", dir: xd(T), children: [F ? E.jsx("p", { className: "md-heading", children: C.addHeading }) : E.jsx("p", { className: "md-lead", children: C.intro }), E.jsx(_d, { config: a, onConfigChange: y, strings: C }), F ? E.jsxs(E.Fragment, { children: [E.jsx("p", { className: "md-heading", children: C.savedHeading }), E.jsx(Pd, { config: a, onConfigChange: y, strings: C }), D && E.jsx("p", { className: "md-lead", children: C.fallbackHint }), E.jsx(Ba, { label: C.models, children: a.providers.map((O) => E.jsxs("div", { className: "md-field", children: [E.jsx("label", { htmlFor: `md-model-${O.provider}`, children: Xe[O.provider].name }), E.jsx(zd, { credential: O, ollamaUrl: a.ollamaUrl, onChange: (K) => y(Ol(a, O.provider, { model: K })) })] }, O.provider)) })] }) : E.jsx("p", { className: "md-lead", children: C.severalHint }), E.jsx(Ba, { label: B, children: E.jsxs("div", { className: "md-favorite", role: "radiogroup", "aria-label": C.favoriteGroupAriaLabel, children: [E.jsxs("div", { className: "md-favorite-options", children: [E.jsxs("label", { className: "md-favorite-option", children: [E.jsx("input", { type: "radio", name: "md-external-chat-favorite", checked: f === null, onChange: () => N(null) }), C.favoriteNone] }), Rd.map((O) => E.jsxs("label", { className: "md-favorite-option", children: [E.jsx("input", { type: "radio", name: "md-external-chat-favorite", checked: f === O.id, onChange: () => N(O.id) }), O.name] }, O.id))] }), E.jsx("p", { className: "md-favorite-hint", children: C.favoriteHint })] }) }), E.jsx("a", { className: "md-glossary-link", href: j, target: "_blank", rel: "noreferrer", children: C.glossaryLinkText })] });
}
const Ml = "astra|fable|flash|flash-lite|haiku|instant|luna|max|mini|nano|opus|pro|sol|sonnet|terra|turbo|ultra|versatile", tc = String.raw`\d+(?:[.-]\d{1,2})?`, nc = String.raw`(?:-(\d{4})-?(\d{2})-?(\d{2}))?`, jd = new RegExp(`^gemini-(${tc})-(${Ml})$`), Od = new RegExp(`^claude-(${Ml})-(${tc})${nc}$`), Md = new RegExp(String.raw`^gpt-(\d+(?:\.\d+)?o?)(?:-(${Ml}))?${nc}$`), Ad = /^openai\/gpt-oss-(\d+b)$/, Dd = new RegExp(
  String.raw`^llama-?(\d+(?:\.\d+)?)(?:[-:](\d+b))?(?:-(${Ml}))?(?::latest)?$`
), Fd = { mistral: "Mistral", "qwen2.5": "Qwen 2.5" }, Ud = (a) => a.charAt(0).toUpperCase() + a.slice(1), jl = (a) => a ? ` ${a.split("-").map(Ud).join(" ")}` : "", Qa = (a = "") => a.replace("-", ".");
function $d(a) {
  var f;
  let y = jd.exec(a);
  return y ? { name: `Gemini ${Qa(y[1])}${jl(y[2])}` } : (y = Od.exec(a), y ? { name: `Claude${jl(y[1])} ${Qa(y[2])}`, ...Ya(y.slice(3)) } : (y = Md.exec(a), y ? { name: `GPT-${y[1]}${jl(y[2])}`, ...Ya(y.slice(3)) } : (y = Ad.exec(a), y ? { name: `GPT-OSS ${(f = y[1]) == null ? void 0 : f.toUpperCase()}` } : (y = Dd.exec(a), y ? { name: `Llama ${y[1]}${y[2] ? ` ${y[2].toUpperCase()}` : ""}${jl(y[3])}` } : { name: Fd[a.replace(/:latest$/, "")] ?? a }))));
}
function Ya(a) {
  return a[0] ? { date: a.join("-") } : {};
}
function Hd(a) {
  const y = a.map($d), f = y.map(({ name: T }) => T), N = (T) => f.indexOf(T) !== f.lastIndexOf(T), j = y.map(
    ({ name: T, date: C }) => N(T) && C ? `${T} (${C})` : T
  );
  return j.map(
    (T, C) => j.indexOf(T) !== j.lastIndexOf(T) ? a[C] ?? T : T
  );
}
Object.assign(On.gemini, { name: "Google AI Mode" });
Object.assign(Xe.openai, { name: "OpenAI GPT" });
Object.assign(Xe.ollama, { name: "Ollama" });
function Ga(a) {
  for (const y of a.querySelectorAll('select[id^="md-model-"]')) {
    const f = [...y.options], N = Hd(f.map((j) => j.value));
    f.forEach((j, T) => j.label = N[T] ?? j.value);
  }
}
function Kd(a) {
  const y = new MutationObserver(() => Ga(a));
  return y.observe(a, { childList: !0, subtree: !0 }), Ga(a), () => y.disconnect();
}
const rc = {
  he: {
    title: "אין לך מפתח, או שזה מסובך? אפשר גם בלי",
    how: "השאלה עוברת לצ'אט חינמי, והתשובה מופיעה שם ולא כאן.",
    choose: "באיזה צ'אט להשתמש?",
    eachTime: "לבחור כל פעם",
    next: (a) => a ? `נבחר ${a}. בשיחה עם ה-AI שולחים שאלה, ואז לוחצים למעלה על ״AI ↗״.` : "בשיחה עם ה-AI שולחים שאלה, לוחצים למעלה על ״AI ↗״ ובוחרים צ'אט.",
    withKey: "יש לך מפתח? התשובות יופיעו כאן",
    whatKey: "מפתח הוא קוד אישי ששירות AI נותן לך, ויש גם בחינם.",
    keyNote: "המפתח נשמר רק בדפדפן הזה, ונשלח רק לשירות שלו."
  },
  en: {
    title: "No key, or is it too complicated? You can do without",
    how: "Your question goes to a free chat, and the answer is there, not here.",
    choose: "Which chat to use?",
    eachTime: "Choose each time",
    next: (a) => a ? `${a} is chosen. In the chat with the AI send a question, then tap “AI ↗” at its top.` : "In the chat with the AI send a question, tap “AI ↗” at its top and choose a chat.",
    withKey: "Have a key? The answers will be here",
    whatKey: "A key is a personal code that an AI service gives you. Some are free.",
    keyNote: "The key is kept only in this browser, and is sent only to its own service."
  },
  fr: {
    title: "Pas de clé, ou trop compliqué ? On peut s’en passer",
    how: "La question passe à un chat gratuit, et la réponse s’affiche là-bas, pas ici.",
    choose: "Quel chat utiliser ?",
    eachTime: "Choisir chaque fois",
    next: (a) => a ? `${a} est choisi. Dans le chat avec l’IA, envoyez une question, puis appuyez en haut sur « IA ↗ ».` : "Dans le chat avec l’IA, envoyez une question, appuyez en haut sur « IA ↗ » et choisissez un chat.",
    withKey: "Vous avez une clé ? Les réponses seront ici",
    whatKey: "Une clé est un code personnel donné par un service d’IA. Certaines sont gratuites.",
    keyNote: "La clé reste dans ce navigateur, et n’est envoyée qu’à son propre service."
  }
}, Vd = [
  "chatgpt",
  "claude",
  "geminiApp",
  "gemini",
  "groq",
  null
];
function Bd({ locale: a }) {
  return /* @__PURE__ */ E.jsx("p", { className: "ai-key-note", children: rc[a].keyNote });
}
function Wd({ locale: a, favorite: y, onFavoriteChange: f }) {
  const N = rc[a];
  return /* @__PURE__ */ E.jsxs(E.Fragment, { children: [
    /* @__PURE__ */ E.jsxs("section", { className: "no-key", "aria-labelledby": "no-key-title", children: [
      /* @__PURE__ */ E.jsx("h4", { id: "no-key-title", children: N.title }),
      /* @__PURE__ */ E.jsx("p", { children: N.how }),
      /* @__PURE__ */ E.jsx("p", { id: "no-key-choose", children: N.choose }),
      /* @__PURE__ */ E.jsx("div", { className: "no-key-chats", role: "group", "aria-labelledby": "no-key-choose", children: Vd.map((j) => /* @__PURE__ */ E.jsx(
        "button",
        {
          type: "button",
          "aria-pressed": y === j,
          onClick: () => f(j),
          children: j ? On[j].name : N.eachTime
        },
        j
      )) }),
      /* @__PURE__ */ E.jsx("p", { className: "no-key-next", role: "status", children: N.next(y && On[y].name) })
    ] }),
    /* @__PURE__ */ E.jsx("h4", { className: "with-key", children: N.withKey }),
    /* @__PURE__ */ E.jsx("p", { className: "with-key-what", children: N.whatKey })
  ] });
}
const Xa = { config: "shas-radar:ai-config" }, qa = "shas-radar:ai-external-chat-favorite", Za = "shas-radar:locale-changed";
function lc(a) {
  return a === "en" || a === "fr" || a === "he";
}
function Qd() {
  const a = document.documentElement.lang;
  return lc(a) ? a : "he";
}
function Yd() {
  const [a, y] = ke.useState(Qd), [f, N] = ke.useState(() => ld(Xa)), [j, T] = ke.useState(
    () => ud(void 0, qa)
  );
  ke.useEffect(() => {
    function O(K) {
      const H = K.detail;
      typeof H == "string" && lc(H) && y(H);
    }
    return window.addEventListener(Za, O), () => window.removeEventListener(Za, O);
  }, []);
  const C = ke.useRef(null);
  ke.useEffect(() => C.current ? Kd(C.current) : void 0, []);
  function F(O) {
    N(O), od(O, void 0, Xa);
  }
  function D(O) {
    T(O), sd(O, void 0, qa);
  }
  const B = f.providers.length > 0;
  return /* @__PURE__ */ E.jsxs("div", { ref: C, className: B ? void 0 : "without-key", children: [
    !B && /* @__PURE__ */ E.jsx(Wd, { locale: a, favorite: j, onFavoriteChange: D }),
    /* @__PURE__ */ E.jsx(Bd, { locale: a }),
    /* @__PURE__ */ E.jsx(
      Id,
      {
        config: f,
        onConfigChange: F,
        externalChatFavorite: j,
        onExternalChatFavoriteChange: D,
        locale: a
      }
    )
  ] });
}
const Ja = document.getElementById("ai-model-picker-root");
Ja && yd.createRoot(Ja).render(
  /* @__PURE__ */ E.jsx(ke.StrictMode, { children: /* @__PURE__ */ E.jsx(Yd, {}) })
);
