import { c as Ga, P as ft, d as Ta, l as Xf, m as qf, b as Zf, s as Jf } from "./chunk-currentConfig.js";
const Sr = {
  chatgpt: {
    id: "chatgpt",
    name: "ChatGPT",
    homeUrl: "https://chatgpt.com/",
    buildUrl: (c) => `https://chatgpt.com/?${new URLSearchParams({ q: c, hints: "search" })}`
  },
  claude: {
    id: "claude",
    name: "Claude",
    homeUrl: "https://claude.ai/new",
    buildUrl: (c) => `https://claude.ai/new?${new URLSearchParams({ q: c })}`
  },
  gemini: {
    id: "gemini",
    name: "Gemini (Google AI Mode)",
    homeUrl: "https://www.google.com/",
    // gemini.google.com itself has no known prefill parameter. Google
    // Search's AI Mode does (`udm=50`), and is the more reliable target for
    // "ask Google's AI this" — that's what this actually opens.
    buildUrl: (c) => `https://www.google.com/search?${new URLSearchParams({ q: c, udm: "50" })}`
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
}, Xa = "aiExternalChatFavorite";
function bf(c) {
  return Object.hasOwn(Sr, c);
}
function ed(c, x = Xa) {
  const d = Ga().getItem(x);
  return d !== null && bf(d) ? d : null;
}
function td(c, x, d = Xa) {
  const P = Ga();
  c === null ? P.removeItem(d) : P.setItem(d, c);
}
var zo = { exports: {} }, kr = {}, Lo = { exports: {} }, W = {};
/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var Ra;
function nd() {
  if (Ra) return W;
  Ra = 1;
  var c = Symbol.for("react.element"), x = Symbol.for("react.portal"), d = Symbol.for("react.fragment"), P = Symbol.for("react.strict_mode"), U = Symbol.for("react.profiler"), D = Symbol.for("react.provider"), z = Symbol.for("react.context"), O = Symbol.for("react.forward_ref"), M = Symbol.for("react.suspense"), H = Symbol.for("react.memo"), A = Symbol.for("react.lazy"), K = Symbol.iterator;
  function V(f) {
    return f === null || typeof f != "object" ? null : (f = K && f[K] || f["@@iterator"], typeof f == "function" ? f : null);
  }
  var we = { isMounted: function() {
    return !1;
  }, enqueueForceUpdate: function() {
  }, enqueueReplaceState: function() {
  }, enqueueSetState: function() {
  } }, Se = Object.assign, te = {};
  function J(f, y, B) {
    this.props = f, this.context = y, this.refs = te, this.updater = B || we;
  }
  J.prototype.isReactComponent = {}, J.prototype.setState = function(f, y) {
    if (typeof f != "object" && typeof f != "function" && f != null) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
    this.updater.enqueueSetState(this, f, y, "setState");
  }, J.prototype.forceUpdate = function(f) {
    this.updater.enqueueForceUpdate(this, f, "forceUpdate");
  };
  function Y() {
  }
  Y.prototype = J.prototype;
  function Ce(f, y, B) {
    this.props = f, this.context = y, this.refs = te, this.updater = B || we;
  }
  var Ke = Ce.prototype = new Y();
  Ke.constructor = Ce, Se(Ke, J.prototype), Ke.isPureReactComponent = !0;
  var _e = Array.isArray, nt = Object.prototype.hasOwnProperty, Re = { current: null }, Oe = { key: !0, ref: !0, __self: !0, __source: !0 };
  function Xe(f, y, B) {
    var Q, X = {}, q = null, ne = null;
    if (y != null) for (Q in y.ref !== void 0 && (ne = y.ref), y.key !== void 0 && (q = "" + y.key), y) nt.call(y, Q) && !Oe.hasOwnProperty(Q) && (X[Q] = y[Q]);
    var b = arguments.length - 2;
    if (b === 1) X.children = B;
    else if (1 < b) {
      for (var oe = Array(b), Be = 0; Be < b; Be++) oe[Be] = arguments[Be + 2];
      X.children = oe;
    }
    if (f && f.defaultProps) for (Q in b = f.defaultProps, b) X[Q] === void 0 && (X[Q] = b[Q]);
    return { $$typeof: c, type: f, key: q, ref: ne, props: X, _owner: Re.current };
  }
  function zt(f, y) {
    return { $$typeof: c, type: f.type, key: y, ref: f.ref, props: f.props, _owner: f._owner };
  }
  function kt(f) {
    return typeof f == "object" && f !== null && f.$$typeof === c;
  }
  function Gt(f) {
    var y = { "=": "=0", ":": "=2" };
    return "$" + f.replace(/[=:]/g, function(B) {
      return y[B];
    });
  }
  var dt = /\/+/g;
  function Ve(f, y) {
    return typeof f == "object" && f !== null && f.key != null ? Gt("" + f.key) : y.toString(36);
  }
  function rt(f, y, B, Q, X) {
    var q = typeof f;
    (q === "undefined" || q === "boolean") && (f = null);
    var ne = !1;
    if (f === null) ne = !0;
    else switch (q) {
      case "string":
      case "number":
        ne = !0;
        break;
      case "object":
        switch (f.$$typeof) {
          case c:
          case x:
            ne = !0;
        }
    }
    if (ne) return ne = f, X = X(ne), f = Q === "" ? "." + Ve(ne, 0) : Q, _e(X) ? (B = "", f != null && (B = f.replace(dt, "$&/") + "/"), rt(X, y, B, "", function(Be) {
      return Be;
    })) : X != null && (kt(X) && (X = zt(X, B + (!X.key || ne && ne.key === X.key ? "" : ("" + X.key).replace(dt, "$&/") + "/") + f)), y.push(X)), 1;
    if (ne = 0, Q = Q === "" ? "." : Q + ":", _e(f)) for (var b = 0; b < f.length; b++) {
      q = f[b];
      var oe = Q + Ve(q, b);
      ne += rt(q, y, B, oe, X);
    }
    else if (oe = V(f), typeof oe == "function") for (f = oe.call(f), b = 0; !(q = f.next()).done; ) q = q.value, oe = Q + Ve(q, b++), ne += rt(q, y, B, oe, X);
    else if (q === "object") throw y = String(f), Error("Objects are not valid as a React child (found: " + (y === "[object Object]" ? "object with keys {" + Object.keys(f).join(", ") + "}" : y) + "). If you meant to render a collection of children, use an array instead.");
    return ne;
  }
  function pt(f, y, B) {
    if (f == null) return f;
    var Q = [], X = 0;
    return rt(f, Q, "", "", function(q) {
      return y.call(B, q, X++);
    }), Q;
  }
  function Me(f) {
    if (f._status === -1) {
      var y = f._result;
      y = y(), y.then(function(B) {
        (f._status === 0 || f._status === -1) && (f._status = 1, f._result = B);
      }, function(B) {
        (f._status === 0 || f._status === -1) && (f._status = 2, f._result = B);
      }), f._status === -1 && (f._status = 0, f._result = y);
    }
    if (f._status === 1) return f._result.default;
    throw f._result;
  }
  var ce = { current: null }, E = { transition: null }, F = { ReactCurrentDispatcher: ce, ReactCurrentBatchConfig: E, ReactCurrentOwner: Re };
  function N() {
    throw Error("act(...) is not supported in production builds of React.");
  }
  return W.Children = { map: pt, forEach: function(f, y, B) {
    pt(f, function() {
      y.apply(this, arguments);
    }, B);
  }, count: function(f) {
    var y = 0;
    return pt(f, function() {
      y++;
    }), y;
  }, toArray: function(f) {
    return pt(f, function(y) {
      return y;
    }) || [];
  }, only: function(f) {
    if (!kt(f)) throw Error("React.Children.only expected to receive a single React element child.");
    return f;
  } }, W.Component = J, W.Fragment = d, W.Profiler = U, W.PureComponent = Ce, W.StrictMode = P, W.Suspense = M, W.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = F, W.act = N, W.cloneElement = function(f, y, B) {
    if (f == null) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + f + ".");
    var Q = Se({}, f.props), X = f.key, q = f.ref, ne = f._owner;
    if (y != null) {
      if (y.ref !== void 0 && (q = y.ref, ne = Re.current), y.key !== void 0 && (X = "" + y.key), f.type && f.type.defaultProps) var b = f.type.defaultProps;
      for (oe in y) nt.call(y, oe) && !Oe.hasOwnProperty(oe) && (Q[oe] = y[oe] === void 0 && b !== void 0 ? b[oe] : y[oe]);
    }
    var oe = arguments.length - 2;
    if (oe === 1) Q.children = B;
    else if (1 < oe) {
      b = Array(oe);
      for (var Be = 0; Be < oe; Be++) b[Be] = arguments[Be + 2];
      Q.children = b;
    }
    return { $$typeof: c, type: f.type, key: X, ref: q, props: Q, _owner: ne };
  }, W.createContext = function(f) {
    return f = { $$typeof: z, _currentValue: f, _currentValue2: f, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null }, f.Provider = { $$typeof: D, _context: f }, f.Consumer = f;
  }, W.createElement = Xe, W.createFactory = function(f) {
    var y = Xe.bind(null, f);
    return y.type = f, y;
  }, W.createRef = function() {
    return { current: null };
  }, W.forwardRef = function(f) {
    return { $$typeof: O, render: f };
  }, W.isValidElement = kt, W.lazy = function(f) {
    return { $$typeof: A, _payload: { _status: -1, _result: f }, _init: Me };
  }, W.memo = function(f, y) {
    return { $$typeof: H, type: f, compare: y === void 0 ? null : y };
  }, W.startTransition = function(f) {
    var y = E.transition;
    E.transition = {};
    try {
      f();
    } finally {
      E.transition = y;
    }
  }, W.unstable_act = N, W.useCallback = function(f, y) {
    return ce.current.useCallback(f, y);
  }, W.useContext = function(f) {
    return ce.current.useContext(f);
  }, W.useDebugValue = function() {
  }, W.useDeferredValue = function(f) {
    return ce.current.useDeferredValue(f);
  }, W.useEffect = function(f, y) {
    return ce.current.useEffect(f, y);
  }, W.useId = function() {
    return ce.current.useId();
  }, W.useImperativeHandle = function(f, y, B) {
    return ce.current.useImperativeHandle(f, y, B);
  }, W.useInsertionEffect = function(f, y) {
    return ce.current.useInsertionEffect(f, y);
  }, W.useLayoutEffect = function(f, y) {
    return ce.current.useLayoutEffect(f, y);
  }, W.useMemo = function(f, y) {
    return ce.current.useMemo(f, y);
  }, W.useReducer = function(f, y, B) {
    return ce.current.useReducer(f, y, B);
  }, W.useRef = function(f) {
    return ce.current.useRef(f);
  }, W.useState = function(f) {
    return ce.current.useState(f);
  }, W.useSyncExternalStore = function(f, y, B) {
    return ce.current.useSyncExternalStore(f, y, B);
  }, W.useTransition = function() {
    return ce.current.useTransition();
  }, W.version = "18.3.1", W;
}
var ja;
function Oo() {
  return ja || (ja = 1, Lo.exports = nd()), Lo.exports;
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
var Ia;
function rd() {
  if (Ia) return kr;
  Ia = 1;
  var c = Oo(), x = Symbol.for("react.element"), d = Symbol.for("react.fragment"), P = Object.prototype.hasOwnProperty, U = c.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, D = { key: !0, ref: !0, __self: !0, __source: !0 };
  function z(O, M, H) {
    var A, K = {}, V = null, we = null;
    H !== void 0 && (V = "" + H), M.key !== void 0 && (V = "" + M.key), M.ref !== void 0 && (we = M.ref);
    for (A in M) P.call(M, A) && !D.hasOwnProperty(A) && (K[A] = M[A]);
    if (O && O.defaultProps) for (A in M = O.defaultProps, M) K[A] === void 0 && (K[A] = M[A]);
    return { $$typeof: x, type: O, key: V, ref: we, props: K, _owner: U.current };
  }
  return kr.Fragment = d, kr.jsx = z, kr.jsxs = z, kr;
}
var Oa;
function ld() {
  return Oa || (Oa = 1, zo.exports = rd()), zo.exports;
}
var S = ld(), Te = Oo(), jl = {}, To = { exports: {} }, He = {}, Ro = { exports: {} }, jo = {};
/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var Ma;
function id() {
  return Ma || (Ma = 1, (function(c) {
    function x(E, F) {
      var N = E.length;
      E.push(F);
      e: for (; 0 < N; ) {
        var f = N - 1 >>> 1, y = E[f];
        if (0 < U(y, F)) E[f] = F, E[N] = y, N = f;
        else break e;
      }
    }
    function d(E) {
      return E.length === 0 ? null : E[0];
    }
    function P(E) {
      if (E.length === 0) return null;
      var F = E[0], N = E.pop();
      if (N !== F) {
        E[0] = N;
        e: for (var f = 0, y = E.length, B = y >>> 1; f < B; ) {
          var Q = 2 * (f + 1) - 1, X = E[Q], q = Q + 1, ne = E[q];
          if (0 > U(X, N)) q < y && 0 > U(ne, X) ? (E[f] = ne, E[q] = N, f = q) : (E[f] = X, E[Q] = N, f = Q);
          else if (q < y && 0 > U(ne, N)) E[f] = ne, E[q] = N, f = q;
          else break e;
        }
      }
      return F;
    }
    function U(E, F) {
      var N = E.sortIndex - F.sortIndex;
      return N !== 0 ? N : E.id - F.id;
    }
    if (typeof performance == "object" && typeof performance.now == "function") {
      var D = performance;
      c.unstable_now = function() {
        return D.now();
      };
    } else {
      var z = Date, O = z.now();
      c.unstable_now = function() {
        return z.now() - O;
      };
    }
    var M = [], H = [], A = 1, K = null, V = 3, we = !1, Se = !1, te = !1, J = typeof setTimeout == "function" ? setTimeout : null, Y = typeof clearTimeout == "function" ? clearTimeout : null, Ce = typeof setImmediate < "u" ? setImmediate : null;
    typeof navigator < "u" && navigator.scheduling !== void 0 && navigator.scheduling.isInputPending !== void 0 && navigator.scheduling.isInputPending.bind(navigator.scheduling);
    function Ke(E) {
      for (var F = d(H); F !== null; ) {
        if (F.callback === null) P(H);
        else if (F.startTime <= E) P(H), F.sortIndex = F.expirationTime, x(M, F);
        else break;
        F = d(H);
      }
    }
    function _e(E) {
      if (te = !1, Ke(E), !Se) if (d(M) !== null) Se = !0, Me(nt);
      else {
        var F = d(H);
        F !== null && ce(_e, F.startTime - E);
      }
    }
    function nt(E, F) {
      Se = !1, te && (te = !1, Y(Xe), Xe = -1), we = !0;
      var N = V;
      try {
        for (Ke(F), K = d(M); K !== null && (!(K.expirationTime > F) || E && !Gt()); ) {
          var f = K.callback;
          if (typeof f == "function") {
            K.callback = null, V = K.priorityLevel;
            var y = f(K.expirationTime <= F);
            F = c.unstable_now(), typeof y == "function" ? K.callback = y : K === d(M) && P(M), Ke(F);
          } else P(M);
          K = d(M);
        }
        if (K !== null) var B = !0;
        else {
          var Q = d(H);
          Q !== null && ce(_e, Q.startTime - F), B = !1;
        }
        return B;
      } finally {
        K = null, V = N, we = !1;
      }
    }
    var Re = !1, Oe = null, Xe = -1, zt = 5, kt = -1;
    function Gt() {
      return !(c.unstable_now() - kt < zt);
    }
    function dt() {
      if (Oe !== null) {
        var E = c.unstable_now();
        kt = E;
        var F = !0;
        try {
          F = Oe(!0, E);
        } finally {
          F ? Ve() : (Re = !1, Oe = null);
        }
      } else Re = !1;
    }
    var Ve;
    if (typeof Ce == "function") Ve = function() {
      Ce(dt);
    };
    else if (typeof MessageChannel < "u") {
      var rt = new MessageChannel(), pt = rt.port2;
      rt.port1.onmessage = dt, Ve = function() {
        pt.postMessage(null);
      };
    } else Ve = function() {
      J(dt, 0);
    };
    function Me(E) {
      Oe = E, Re || (Re = !0, Ve());
    }
    function ce(E, F) {
      Xe = J(function() {
        E(c.unstable_now());
      }, F);
    }
    c.unstable_IdlePriority = 5, c.unstable_ImmediatePriority = 1, c.unstable_LowPriority = 4, c.unstable_NormalPriority = 3, c.unstable_Profiling = null, c.unstable_UserBlockingPriority = 2, c.unstable_cancelCallback = function(E) {
      E.callback = null;
    }, c.unstable_continueExecution = function() {
      Se || we || (Se = !0, Me(nt));
    }, c.unstable_forceFrameRate = function(E) {
      0 > E || 125 < E ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : zt = 0 < E ? Math.floor(1e3 / E) : 5;
    }, c.unstable_getCurrentPriorityLevel = function() {
      return V;
    }, c.unstable_getFirstCallbackNode = function() {
      return d(M);
    }, c.unstable_next = function(E) {
      switch (V) {
        case 1:
        case 2:
        case 3:
          var F = 3;
          break;
        default:
          F = V;
      }
      var N = V;
      V = F;
      try {
        return E();
      } finally {
        V = N;
      }
    }, c.unstable_pauseExecution = function() {
    }, c.unstable_requestPaint = function() {
    }, c.unstable_runWithPriority = function(E, F) {
      switch (E) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          E = 3;
      }
      var N = V;
      V = E;
      try {
        return F();
      } finally {
        V = N;
      }
    }, c.unstable_scheduleCallback = function(E, F, N) {
      var f = c.unstable_now();
      switch (typeof N == "object" && N !== null ? (N = N.delay, N = typeof N == "number" && 0 < N ? f + N : f) : N = f, E) {
        case 1:
          var y = -1;
          break;
        case 2:
          y = 250;
          break;
        case 5:
          y = 1073741823;
          break;
        case 4:
          y = 1e4;
          break;
        default:
          y = 5e3;
      }
      return y = N + y, E = { id: A++, callback: F, priorityLevel: E, startTime: N, expirationTime: y, sortIndex: -1 }, N > f ? (E.sortIndex = N, x(H, E), d(M) === null && E === d(H) && (te ? (Y(Xe), Xe = -1) : te = !0, ce(_e, N - f))) : (E.sortIndex = y, x(M, E), Se || we || (Se = !0, Me(nt))), E;
    }, c.unstable_shouldYield = Gt, c.unstable_wrapCallback = function(E) {
      var F = V;
      return function() {
        var N = V;
        V = F;
        try {
          return E.apply(this, arguments);
        } finally {
          V = N;
        }
      };
    };
  })(jo)), jo;
}
var Da;
function od() {
  return Da || (Da = 1, Ro.exports = id()), Ro.exports;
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
var Fa;
function ud() {
  if (Fa) return He;
  Fa = 1;
  var c = Oo(), x = od();
  function d(e) {
    for (var t = "https://reactjs.org/docs/error-decoder.html?invariant=" + e, n = 1; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
    return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  var P = /* @__PURE__ */ new Set(), U = {};
  function D(e, t) {
    z(e, t), z(e + "Capture", t);
  }
  function z(e, t) {
    for (U[e] = t, e = 0; e < t.length; e++) P.add(t[e]);
  }
  var O = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), M = Object.prototype.hasOwnProperty, H = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, A = {}, K = {};
  function V(e) {
    return M.call(K, e) ? !0 : M.call(A, e) ? !1 : H.test(e) ? K[e] = !0 : (A[e] = !0, !1);
  }
  function we(e, t, n, r) {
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
  function Se(e, t, n, r) {
    if (t === null || typeof t > "u" || we(e, t, n, r)) return !0;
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
  function te(e, t, n, r, l, i, o) {
    this.acceptsBooleans = t === 2 || t === 3 || t === 4, this.attributeName = r, this.attributeNamespace = l, this.mustUseProperty = n, this.propertyName = e, this.type = t, this.sanitizeURL = i, this.removeEmptyString = o;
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
  function Ce(e) {
    return e[1].toUpperCase();
  }
  "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e) {
    var t = e.replace(
      Y,
      Ce
    );
    J[t] = new te(t, 1, !1, e, null, !1, !1);
  }), "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e) {
    var t = e.replace(Y, Ce);
    J[t] = new te(t, 1, !1, e, "http://www.w3.org/1999/xlink", !1, !1);
  }), ["xml:base", "xml:lang", "xml:space"].forEach(function(e) {
    var t = e.replace(Y, Ce);
    J[t] = new te(t, 1, !1, e, "http://www.w3.org/XML/1998/namespace", !1, !1);
  }), ["tabIndex", "crossOrigin"].forEach(function(e) {
    J[e] = new te(e, 1, !1, e.toLowerCase(), null, !1, !1);
  }), J.xlinkHref = new te("xlinkHref", 1, !1, "xlink:href", "http://www.w3.org/1999/xlink", !0, !1), ["src", "href", "action", "formAction"].forEach(function(e) {
    J[e] = new te(e, 1, !1, e.toLowerCase(), null, !0, !0);
  });
  function Ke(e, t, n, r) {
    var l = J.hasOwnProperty(t) ? J[t] : null;
    (l !== null ? l.type !== 0 : r || !(2 < t.length) || t[0] !== "o" && t[0] !== "O" || t[1] !== "n" && t[1] !== "N") && (Se(t, n, l, r) && (n = null), r || l === null ? V(t) && (n === null ? e.removeAttribute(t) : e.setAttribute(t, "" + n)) : l.mustUseProperty ? e[l.propertyName] = n === null ? l.type === 3 ? !1 : "" : n : (t = l.attributeName, r = l.attributeNamespace, n === null ? e.removeAttribute(t) : (l = l.type, n = l === 3 || l === 4 && n === !0 ? "" : "" + n, r ? e.setAttributeNS(r, t, n) : e.setAttribute(t, n))));
  }
  var _e = c.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, nt = Symbol.for("react.element"), Re = Symbol.for("react.portal"), Oe = Symbol.for("react.fragment"), Xe = Symbol.for("react.strict_mode"), zt = Symbol.for("react.profiler"), kt = Symbol.for("react.provider"), Gt = Symbol.for("react.context"), dt = Symbol.for("react.forward_ref"), Ve = Symbol.for("react.suspense"), rt = Symbol.for("react.suspense_list"), pt = Symbol.for("react.memo"), Me = Symbol.for("react.lazy"), ce = Symbol.for("react.offscreen"), E = Symbol.iterator;
  function F(e) {
    return e === null || typeof e != "object" ? null : (e = E && e[E] || e["@@iterator"], typeof e == "function" ? e : null);
  }
  var N = Object.assign, f;
  function y(e) {
    if (f === void 0) try {
      throw Error();
    } catch (n) {
      var t = n.stack.trim().match(/\n( *(at )?)/);
      f = t && t[1] || "";
    }
    return `
` + f + e;
  }
  var B = !1;
  function Q(e, t) {
    if (!e || B) return "";
    B = !0;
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
`), i = r.stack.split(`
`), o = l.length - 1, u = i.length - 1; 1 <= o && 0 <= u && l[o] !== i[u]; ) u--;
        for (; 1 <= o && 0 <= u; o--, u--) if (l[o] !== i[u]) {
          if (o !== 1 || u !== 1)
            do
              if (o--, u--, 0 > u || l[o] !== i[u]) {
                var s = `
` + l[o].replace(" at new ", " at ");
                return e.displayName && s.includes("<anonymous>") && (s = s.replace("<anonymous>", e.displayName)), s;
              }
            while (1 <= o && 0 <= u);
          break;
        }
      }
    } finally {
      B = !1, Error.prepareStackTrace = n;
    }
    return (e = e ? e.displayName || e.name : "") ? y(e) : "";
  }
  function X(e) {
    switch (e.tag) {
      case 5:
        return y(e.type);
      case 16:
        return y("Lazy");
      case 13:
        return y("Suspense");
      case 19:
        return y("SuspenseList");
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
      case zt:
        return "Profiler";
      case Xe:
        return "StrictMode";
      case Ve:
        return "Suspense";
      case rt:
        return "SuspenseList";
    }
    if (typeof e == "object") switch (e.$$typeof) {
      case Gt:
        return (e.displayName || "Context") + ".Consumer";
      case kt:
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
        return t === Xe ? "StrictMode" : "Mode";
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
  function oe(e) {
    var t = e.type;
    return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
  }
  function Be(e) {
    var t = oe(e) ? "checked" : "value", n = Object.getOwnPropertyDescriptor(e.constructor.prototype, t), r = "" + e[t];
    if (!e.hasOwnProperty(t) && typeof n < "u" && typeof n.get == "function" && typeof n.set == "function") {
      var l = n.get, i = n.set;
      return Object.defineProperty(e, t, { configurable: !0, get: function() {
        return l.call(this);
      }, set: function(o) {
        r = "" + o, i.call(this, o);
      } }), Object.defineProperty(e, t, { enumerable: n.enumerable }), { getValue: function() {
        return r;
      }, setValue: function(o) {
        r = "" + o;
      }, stopTracking: function() {
        e._valueTracker = null, delete e[t];
      } };
    }
  }
  function Er(e) {
    e._valueTracker || (e._valueTracker = Be(e));
  }
  function Do(e) {
    if (!e) return !1;
    var t = e._valueTracker;
    if (!t) return !0;
    var n = t.getValue(), r = "";
    return e && (r = oe(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n ? (t.setValue(e), !0) : !1;
  }
  function xr(e) {
    if (e = e || (typeof document < "u" ? document : void 0), typeof e > "u") return null;
    try {
      return e.activeElement || e.body;
    } catch {
      return e.body;
    }
  }
  function Ol(e, t) {
    var n = t.checked;
    return N({}, t, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: n ?? e._wrapperState.initialChecked });
  }
  function Fo(e, t) {
    var n = t.defaultValue == null ? "" : t.defaultValue, r = t.checked != null ? t.checked : t.defaultChecked;
    n = b(t.value != null ? t.value : n), e._wrapperState = { initialChecked: r, initialValue: n, controlled: t.type === "checkbox" || t.type === "radio" ? t.checked != null : t.value != null };
  }
  function Ao(e, t) {
    t = t.checked, t != null && Ke(e, "checked", t, !1);
  }
  function Ml(e, t) {
    Ao(e, t);
    var n = b(t.value), r = t.type;
    if (n != null) r === "number" ? (n === 0 && e.value === "" || e.value != n) && (e.value = "" + n) : e.value !== "" + n && (e.value = "" + n);
    else if (r === "submit" || r === "reset") {
      e.removeAttribute("value");
      return;
    }
    t.hasOwnProperty("value") ? Dl(e, t.type, n) : t.hasOwnProperty("defaultValue") && Dl(e, t.type, b(t.defaultValue)), t.checked == null && t.defaultChecked != null && (e.defaultChecked = !!t.defaultChecked);
  }
  function Uo(e, t, n) {
    if (t.hasOwnProperty("value") || t.hasOwnProperty("defaultValue")) {
      var r = t.type;
      if (!(r !== "submit" && r !== "reset" || t.value !== void 0 && t.value !== null)) return;
      t = "" + e._wrapperState.initialValue, n || t === e.value || (e.value = t), e.defaultValue = t;
    }
    n = e.name, n !== "" && (e.name = ""), e.defaultChecked = !!e._wrapperState.initialChecked, n !== "" && (e.name = n);
  }
  function Dl(e, t, n) {
    (t !== "number" || xr(e.ownerDocument) !== e) && (n == null ? e.defaultValue = "" + e._wrapperState.initialValue : e.defaultValue !== "" + n && (e.defaultValue = "" + n));
  }
  var On = Array.isArray;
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
  function Fl(e, t) {
    if (t.dangerouslySetInnerHTML != null) throw Error(d(91));
    return N({}, t, { value: void 0, defaultValue: void 0, children: "" + e._wrapperState.initialValue });
  }
  function $o(e, t) {
    var n = t.value;
    if (n == null) {
      if (n = t.children, t = t.defaultValue, n != null) {
        if (t != null) throw Error(d(92));
        if (On(n)) {
          if (1 < n.length) throw Error(d(93));
          n = n[0];
        }
        t = n;
      }
      t == null && (t = ""), n = t;
    }
    e._wrapperState = { initialValue: b(n) };
  }
  function Ho(e, t) {
    var n = b(t.value), r = b(t.defaultValue);
    n != null && (n = "" + n, n !== e.value && (e.value = n), t.defaultValue == null && e.defaultValue !== n && (e.defaultValue = n)), r != null && (e.defaultValue = "" + r);
  }
  function Ko(e) {
    var t = e.textContent;
    t === e._wrapperState.initialValue && t !== "" && t !== null && (e.value = t);
  }
  function Vo(e) {
    switch (e) {
      case "svg":
        return "http://www.w3.org/2000/svg";
      case "math":
        return "http://www.w3.org/1998/Math/MathML";
      default:
        return "http://www.w3.org/1999/xhtml";
    }
  }
  function Al(e, t) {
    return e == null || e === "http://www.w3.org/1999/xhtml" ? Vo(t) : e === "http://www.w3.org/2000/svg" && t === "foreignObject" ? "http://www.w3.org/1999/xhtml" : e;
  }
  var Cr, Bo = (function(e) {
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
  function Mn(e, t) {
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
  }, Ja = ["Webkit", "ms", "Moz", "O"];
  Object.keys(Dn).forEach(function(e) {
    Ja.forEach(function(t) {
      t = t + e.charAt(0).toUpperCase() + e.substring(1), Dn[t] = Dn[e];
    });
  });
  function Wo(e, t, n) {
    return t == null || typeof t == "boolean" || t === "" ? "" : n || typeof t != "number" || t === 0 || Dn.hasOwnProperty(e) && Dn[e] ? ("" + t).trim() : t + "px";
  }
  function Qo(e, t) {
    e = e.style;
    for (var n in t) if (t.hasOwnProperty(n)) {
      var r = n.indexOf("--") === 0, l = Wo(n, t[n], r);
      n === "float" && (n = "cssFloat"), r ? e.setProperty(n, l) : e[n] = l;
    }
  }
  var ba = N({ menuitem: !0 }, { area: !0, base: !0, br: !0, col: !0, embed: !0, hr: !0, img: !0, input: !0, keygen: !0, link: !0, meta: !0, param: !0, source: !0, track: !0, wbr: !0 });
  function Ul(e, t) {
    if (t) {
      if (ba[e] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(d(137, e));
      if (t.dangerouslySetInnerHTML != null) {
        if (t.children != null) throw Error(d(60));
        if (typeof t.dangerouslySetInnerHTML != "object" || !("__html" in t.dangerouslySetInnerHTML)) throw Error(d(61));
      }
      if (t.style != null && typeof t.style != "object") throw Error(d(62));
    }
  }
  function $l(e, t) {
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
  var Hl = null;
  function Kl(e) {
    return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
  }
  var Vl = null, cn = null, fn = null;
  function Yo(e) {
    if (e = lr(e)) {
      if (typeof Vl != "function") throw Error(d(280));
      var t = e.stateNode;
      t && (t = Yr(t), Vl(e.stateNode, e.type, t));
    }
  }
  function Go(e) {
    cn ? fn ? fn.push(e) : fn = [e] : cn = e;
  }
  function Xo() {
    if (cn) {
      var e = cn, t = fn;
      if (fn = cn = null, Yo(e), t) for (e = 0; e < t.length; e++) Yo(t[e]);
    }
  }
  function qo(e, t) {
    return e(t);
  }
  function Zo() {
  }
  var Bl = !1;
  function Jo(e, t, n) {
    if (Bl) return e(t, n);
    Bl = !0;
    try {
      return qo(e, t, n);
    } finally {
      Bl = !1, (cn !== null || fn !== null) && (Zo(), Xo());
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
    if (n && typeof n != "function") throw Error(d(231, t, typeof n));
    return n;
  }
  var Wl = !1;
  if (O) try {
    var An = {};
    Object.defineProperty(An, "passive", { get: function() {
      Wl = !0;
    } }), window.addEventListener("test", An, An), window.removeEventListener("test", An, An);
  } catch {
    Wl = !1;
  }
  function ec(e, t, n, r, l, i, o, u, s) {
    var h = Array.prototype.slice.call(arguments, 3);
    try {
      t.apply(n, h);
    } catch (g) {
      this.onError(g);
    }
  }
  var Un = !1, _r = null, Nr = !1, Ql = null, tc = { onError: function(e) {
    Un = !0, _r = e;
  } };
  function nc(e, t, n, r, l, i, o, u, s) {
    Un = !1, _r = null, ec.apply(tc, arguments);
  }
  function rc(e, t, n, r, l, i, o, u, s) {
    if (nc.apply(this, arguments), Un) {
      if (Un) {
        var h = _r;
        Un = !1, _r = null;
      } else throw Error(d(198));
      Nr || (Nr = !0, Ql = h);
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
  function bo(e) {
    if (e.tag === 13) {
      var t = e.memoizedState;
      if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function eu(e) {
    if (Xt(e) !== e) throw Error(d(188));
  }
  function lc(e) {
    var t = e.alternate;
    if (!t) {
      if (t = Xt(e), t === null) throw Error(d(188));
      return t !== e ? null : e;
    }
    for (var n = e, r = t; ; ) {
      var l = n.return;
      if (l === null) break;
      var i = l.alternate;
      if (i === null) {
        if (r = l.return, r !== null) {
          n = r;
          continue;
        }
        break;
      }
      if (l.child === i.child) {
        for (i = l.child; i; ) {
          if (i === n) return eu(l), e;
          if (i === r) return eu(l), t;
          i = i.sibling;
        }
        throw Error(d(188));
      }
      if (n.return !== r.return) n = l, r = i;
      else {
        for (var o = !1, u = l.child; u; ) {
          if (u === n) {
            o = !0, n = l, r = i;
            break;
          }
          if (u === r) {
            o = !0, r = l, n = i;
            break;
          }
          u = u.sibling;
        }
        if (!o) {
          for (u = i.child; u; ) {
            if (u === n) {
              o = !0, n = i, r = l;
              break;
            }
            if (u === r) {
              o = !0, r = i, n = l;
              break;
            }
            u = u.sibling;
          }
          if (!o) throw Error(d(189));
        }
      }
      if (n.alternate !== r) throw Error(d(190));
    }
    if (n.tag !== 3) throw Error(d(188));
    return n.stateNode.current === n ? e : t;
  }
  function tu(e) {
    return e = lc(e), e !== null ? nu(e) : null;
  }
  function nu(e) {
    if (e.tag === 5 || e.tag === 6) return e;
    for (e = e.child; e !== null; ) {
      var t = nu(e);
      if (t !== null) return t;
      e = e.sibling;
    }
    return null;
  }
  var ru = x.unstable_scheduleCallback, lu = x.unstable_cancelCallback, ic = x.unstable_shouldYield, oc = x.unstable_requestPaint, de = x.unstable_now, uc = x.unstable_getCurrentPriorityLevel, Yl = x.unstable_ImmediatePriority, iu = x.unstable_UserBlockingPriority, Pr = x.unstable_NormalPriority, sc = x.unstable_LowPriority, ou = x.unstable_IdlePriority, zr = null, mt = null;
  function ac(e) {
    if (mt && typeof mt.onCommitFiberRoot == "function") try {
      mt.onCommitFiberRoot(zr, e, void 0, (e.current.flags & 128) === 128);
    } catch {
    }
  }
  var lt = Math.clz32 ? Math.clz32 : dc, cc = Math.log, fc = Math.LN2;
  function dc(e) {
    return e >>>= 0, e === 0 ? 32 : 31 - (cc(e) / fc | 0) | 0;
  }
  var Lr = 64, Tr = 4194304;
  function $n(e) {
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
    var r = 0, l = e.suspendedLanes, i = e.pingedLanes, o = n & 268435455;
    if (o !== 0) {
      var u = o & ~l;
      u !== 0 ? r = $n(u) : (i &= o, i !== 0 && (r = $n(i)));
    } else o = n & ~l, o !== 0 ? r = $n(o) : i !== 0 && (r = $n(i));
    if (r === 0) return 0;
    if (t !== 0 && t !== r && (t & l) === 0 && (l = r & -r, i = t & -t, l >= i || l === 16 && (i & 4194240) !== 0)) return t;
    if ((r & 4) !== 0 && (r |= n & 16), t = e.entangledLanes, t !== 0) for (e = e.entanglements, t &= r; 0 < t; ) n = 31 - lt(t), l = 1 << n, r |= e[n], t &= ~l;
    return r;
  }
  function pc(e, t) {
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
  function mc(e, t) {
    for (var n = e.suspendedLanes, r = e.pingedLanes, l = e.expirationTimes, i = e.pendingLanes; 0 < i; ) {
      var o = 31 - lt(i), u = 1 << o, s = l[o];
      s === -1 ? ((u & n) === 0 || (u & r) !== 0) && (l[o] = pc(u, t)) : s <= t && (e.expiredLanes |= u), i &= ~u;
    }
  }
  function Gl(e) {
    return e = e.pendingLanes & -1073741825, e !== 0 ? e : e & 1073741824 ? 1073741824 : 0;
  }
  function uu() {
    var e = Lr;
    return Lr <<= 1, (Lr & 4194240) === 0 && (Lr = 64), e;
  }
  function Xl(e) {
    for (var t = [], n = 0; 31 > n; n++) t.push(e);
    return t;
  }
  function Hn(e, t, n) {
    e.pendingLanes |= t, t !== 536870912 && (e.suspendedLanes = 0, e.pingedLanes = 0), e = e.eventTimes, t = 31 - lt(t), e[t] = n;
  }
  function hc(e, t) {
    var n = e.pendingLanes & ~t;
    e.pendingLanes = t, e.suspendedLanes = 0, e.pingedLanes = 0, e.expiredLanes &= t, e.mutableReadLanes &= t, e.entangledLanes &= t, t = e.entanglements;
    var r = e.eventTimes;
    for (e = e.expirationTimes; 0 < n; ) {
      var l = 31 - lt(n), i = 1 << l;
      t[l] = 0, r[l] = -1, e[l] = -1, n &= ~i;
    }
  }
  function ql(e, t) {
    var n = e.entangledLanes |= t;
    for (e = e.entanglements; n; ) {
      var r = 31 - lt(n), l = 1 << r;
      l & t | e[r] & t && (e[r] |= t), n &= ~l;
    }
  }
  var ee = 0;
  function su(e) {
    return e &= -e, 1 < e ? 4 < e ? (e & 268435455) !== 0 ? 16 : 536870912 : 4 : 1;
  }
  var au, Zl, cu, fu, du, Jl = !1, jr = [], Lt = null, Tt = null, Rt = null, Kn = /* @__PURE__ */ new Map(), Vn = /* @__PURE__ */ new Map(), jt = [], vc = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
  function pu(e, t) {
    switch (e) {
      case "focusin":
      case "focusout":
        Lt = null;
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
        Kn.delete(t.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        Vn.delete(t.pointerId);
    }
  }
  function Bn(e, t, n, r, l, i) {
    return e === null || e.nativeEvent !== i ? (e = { blockedOn: t, domEventName: n, eventSystemFlags: r, nativeEvent: i, targetContainers: [l] }, t !== null && (t = lr(t), t !== null && Zl(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, l !== null && t.indexOf(l) === -1 && t.push(l), e);
  }
  function yc(e, t, n, r, l) {
    switch (t) {
      case "focusin":
        return Lt = Bn(Lt, e, t, n, r, l), !0;
      case "dragenter":
        return Tt = Bn(Tt, e, t, n, r, l), !0;
      case "mouseover":
        return Rt = Bn(Rt, e, t, n, r, l), !0;
      case "pointerover":
        var i = l.pointerId;
        return Kn.set(i, Bn(Kn.get(i) || null, e, t, n, r, l)), !0;
      case "gotpointercapture":
        return i = l.pointerId, Vn.set(i, Bn(Vn.get(i) || null, e, t, n, r, l)), !0;
    }
    return !1;
  }
  function mu(e) {
    var t = qt(e.target);
    if (t !== null) {
      var n = Xt(t);
      if (n !== null) {
        if (t = n.tag, t === 13) {
          if (t = bo(n), t !== null) {
            e.blockedOn = t, du(e.priority, function() {
              cu(n);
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
  function Ir(e) {
    if (e.blockedOn !== null) return !1;
    for (var t = e.targetContainers; 0 < t.length; ) {
      var n = ei(e.domEventName, e.eventSystemFlags, t[0], e.nativeEvent);
      if (n === null) {
        n = e.nativeEvent;
        var r = new n.constructor(n.type, n);
        Hl = r, n.target.dispatchEvent(r), Hl = null;
      } else return t = lr(n), t !== null && Zl(t), e.blockedOn = n, !1;
      t.shift();
    }
    return !0;
  }
  function hu(e, t, n) {
    Ir(e) && n.delete(t);
  }
  function gc() {
    Jl = !1, Lt !== null && Ir(Lt) && (Lt = null), Tt !== null && Ir(Tt) && (Tt = null), Rt !== null && Ir(Rt) && (Rt = null), Kn.forEach(hu), Vn.forEach(hu);
  }
  function Wn(e, t) {
    e.blockedOn === t && (e.blockedOn = null, Jl || (Jl = !0, x.unstable_scheduleCallback(x.unstable_NormalPriority, gc)));
  }
  function Qn(e) {
    function t(l) {
      return Wn(l, e);
    }
    if (0 < jr.length) {
      Wn(jr[0], e);
      for (var n = 1; n < jr.length; n++) {
        var r = jr[n];
        r.blockedOn === e && (r.blockedOn = null);
      }
    }
    for (Lt !== null && Wn(Lt, e), Tt !== null && Wn(Tt, e), Rt !== null && Wn(Rt, e), Kn.forEach(t), Vn.forEach(t), n = 0; n < jt.length; n++) r = jt[n], r.blockedOn === e && (r.blockedOn = null);
    for (; 0 < jt.length && (n = jt[0], n.blockedOn === null); ) mu(n), n.blockedOn === null && jt.shift();
  }
  var dn = _e.ReactCurrentBatchConfig, Or = !0;
  function kc(e, t, n, r) {
    var l = ee, i = dn.transition;
    dn.transition = null;
    try {
      ee = 1, bl(e, t, n, r);
    } finally {
      ee = l, dn.transition = i;
    }
  }
  function wc(e, t, n, r) {
    var l = ee, i = dn.transition;
    dn.transition = null;
    try {
      ee = 4, bl(e, t, n, r);
    } finally {
      ee = l, dn.transition = i;
    }
  }
  function bl(e, t, n, r) {
    if (Or) {
      var l = ei(e, t, n, r);
      if (l === null) yi(e, t, r, Mr, n), pu(e, r);
      else if (yc(l, e, t, n, r)) r.stopPropagation();
      else if (pu(e, r), t & 4 && -1 < vc.indexOf(e)) {
        for (; l !== null; ) {
          var i = lr(l);
          if (i !== null && au(i), i = ei(e, t, n, r), i === null && yi(e, t, r, Mr, n), i === l) break;
          l = i;
        }
        l !== null && r.stopPropagation();
      } else yi(e, t, r, null, n);
    }
  }
  var Mr = null;
  function ei(e, t, n, r) {
    if (Mr = null, e = Kl(r), e = qt(e), e !== null) if (t = Xt(e), t === null) e = null;
    else if (n = t.tag, n === 13) {
      if (e = bo(t), e !== null) return e;
      e = null;
    } else if (n === 3) {
      if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
      e = null;
    } else t !== e && (e = null);
    return Mr = e, null;
  }
  function vu(e) {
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
        switch (uc()) {
          case Yl:
            return 1;
          case iu:
            return 4;
          case Pr:
          case sc:
            return 16;
          case ou:
            return 536870912;
          default:
            return 16;
        }
      default:
        return 16;
    }
  }
  var It = null, ti = null, Dr = null;
  function yu() {
    if (Dr) return Dr;
    var e, t = ti, n = t.length, r, l = "value" in It ? It.value : It.textContent, i = l.length;
    for (e = 0; e < n && t[e] === l[e]; e++) ;
    var o = n - e;
    for (r = 1; r <= o && t[n - r] === l[i - r]; r++) ;
    return Dr = l.slice(e, 1 < r ? 1 - r : void 0);
  }
  function Fr(e) {
    var t = e.keyCode;
    return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
  }
  function Ar() {
    return !0;
  }
  function gu() {
    return !1;
  }
  function We(e) {
    function t(n, r, l, i, o) {
      this._reactName = n, this._targetInst = l, this.type = r, this.nativeEvent = i, this.target = o, this.currentTarget = null;
      for (var u in e) e.hasOwnProperty(u) && (n = e[u], this[u] = n ? n(i) : i[u]);
      return this.isDefaultPrevented = (i.defaultPrevented != null ? i.defaultPrevented : i.returnValue === !1) ? Ar : gu, this.isPropagationStopped = gu, this;
    }
    return N(t.prototype, { preventDefault: function() {
      this.defaultPrevented = !0;
      var n = this.nativeEvent;
      n && (n.preventDefault ? n.preventDefault() : typeof n.returnValue != "unknown" && (n.returnValue = !1), this.isDefaultPrevented = Ar);
    }, stopPropagation: function() {
      var n = this.nativeEvent;
      n && (n.stopPropagation ? n.stopPropagation() : typeof n.cancelBubble != "unknown" && (n.cancelBubble = !0), this.isPropagationStopped = Ar);
    }, persist: function() {
    }, isPersistent: Ar }), t;
  }
  var pn = { eventPhase: 0, bubbles: 0, cancelable: 0, timeStamp: function(e) {
    return e.timeStamp || Date.now();
  }, defaultPrevented: 0, isTrusted: 0 }, ni = We(pn), Yn = N({}, pn, { view: 0, detail: 0 }), Sc = We(Yn), ri, li, Gn, Ur = N({}, Yn, { screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, getModifierState: oi, button: 0, buttons: 0, relatedTarget: function(e) {
    return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
  }, movementX: function(e) {
    return "movementX" in e ? e.movementX : (e !== Gn && (Gn && e.type === "mousemove" ? (ri = e.screenX - Gn.screenX, li = e.screenY - Gn.screenY) : li = ri = 0, Gn = e), ri);
  }, movementY: function(e) {
    return "movementY" in e ? e.movementY : li;
  } }), ku = We(Ur), Ec = N({}, Ur, { dataTransfer: 0 }), xc = We(Ec), Cc = N({}, Yn, { relatedTarget: 0 }), ii = We(Cc), _c = N({}, pn, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }), Nc = We(_c), Pc = N({}, pn, { clipboardData: function(e) {
    return "clipboardData" in e ? e.clipboardData : window.clipboardData;
  } }), zc = We(Pc), Lc = N({}, pn, { data: 0 }), wu = We(Lc), Tc = {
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
  }, Rc = {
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
  }, jc = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
  function Ic(e) {
    var t = this.nativeEvent;
    return t.getModifierState ? t.getModifierState(e) : (e = jc[e]) ? !!t[e] : !1;
  }
  function oi() {
    return Ic;
  }
  var Oc = N({}, Yn, { key: function(e) {
    if (e.key) {
      var t = Tc[e.key] || e.key;
      if (t !== "Unidentified") return t;
    }
    return e.type === "keypress" ? (e = Fr(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Rc[e.keyCode] || "Unidentified" : "";
  }, code: 0, location: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, repeat: 0, locale: 0, getModifierState: oi, charCode: function(e) {
    return e.type === "keypress" ? Fr(e) : 0;
  }, keyCode: function(e) {
    return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
  }, which: function(e) {
    return e.type === "keypress" ? Fr(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
  } }), Mc = We(Oc), Dc = N({}, Ur, { pointerId: 0, width: 0, height: 0, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: 0, isPrimary: 0 }), Su = We(Dc), Fc = N({}, Yn, { touches: 0, targetTouches: 0, changedTouches: 0, altKey: 0, metaKey: 0, ctrlKey: 0, shiftKey: 0, getModifierState: oi }), Ac = We(Fc), Uc = N({}, pn, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }), $c = We(Uc), Hc = N({}, Ur, {
    deltaX: function(e) {
      return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
    },
    deltaY: function(e) {
      return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), Kc = We(Hc), Vc = [9, 13, 27, 32], ui = O && "CompositionEvent" in window, Xn = null;
  O && "documentMode" in document && (Xn = document.documentMode);
  var Bc = O && "TextEvent" in window && !Xn, Eu = O && (!ui || Xn && 8 < Xn && 11 >= Xn), xu = " ", Cu = !1;
  function _u(e, t) {
    switch (e) {
      case "keyup":
        return Vc.indexOf(t.keyCode) !== -1;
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
  function Nu(e) {
    return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
  }
  var mn = !1;
  function Wc(e, t) {
    switch (e) {
      case "compositionend":
        return Nu(t);
      case "keypress":
        return t.which !== 32 ? null : (Cu = !0, xu);
      case "textInput":
        return e = t.data, e === xu && Cu ? null : e;
      default:
        return null;
    }
  }
  function Qc(e, t) {
    if (mn) return e === "compositionend" || !ui && _u(e, t) ? (e = yu(), Dr = ti = It = null, mn = !1, e) : null;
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
        return Eu && t.locale !== "ko" ? null : t.data;
      default:
        return null;
    }
  }
  var Yc = { color: !0, date: !0, datetime: !0, "datetime-local": !0, email: !0, month: !0, number: !0, password: !0, range: !0, search: !0, tel: !0, text: !0, time: !0, url: !0, week: !0 };
  function Pu(e) {
    var t = e && e.nodeName && e.nodeName.toLowerCase();
    return t === "input" ? !!Yc[e.type] : t === "textarea";
  }
  function zu(e, t, n, r) {
    Go(r), t = Br(t, "onChange"), 0 < t.length && (n = new ni("onChange", "change", null, n, r), e.push({ event: n, listeners: t }));
  }
  var qn = null, Zn = null;
  function Gc(e) {
    Qu(e, 0);
  }
  function $r(e) {
    var t = kn(e);
    if (Do(t)) return e;
  }
  function Xc(e, t) {
    if (e === "change") return t;
  }
  var Lu = !1;
  if (O) {
    var si;
    if (O) {
      var ai = "oninput" in document;
      if (!ai) {
        var Tu = document.createElement("div");
        Tu.setAttribute("oninput", "return;"), ai = typeof Tu.oninput == "function";
      }
      si = ai;
    } else si = !1;
    Lu = si && (!document.documentMode || 9 < document.documentMode);
  }
  function Ru() {
    qn && (qn.detachEvent("onpropertychange", ju), Zn = qn = null);
  }
  function ju(e) {
    if (e.propertyName === "value" && $r(Zn)) {
      var t = [];
      zu(t, Zn, e, Kl(e)), Jo(Gc, t);
    }
  }
  function qc(e, t, n) {
    e === "focusin" ? (Ru(), qn = t, Zn = n, qn.attachEvent("onpropertychange", ju)) : e === "focusout" && Ru();
  }
  function Zc(e) {
    if (e === "selectionchange" || e === "keyup" || e === "keydown") return $r(Zn);
  }
  function Jc(e, t) {
    if (e === "click") return $r(t);
  }
  function bc(e, t) {
    if (e === "input" || e === "change") return $r(t);
  }
  function ef(e, t) {
    return e === t && (e !== 0 || 1 / e === 1 / t) || e !== e && t !== t;
  }
  var it = typeof Object.is == "function" ? Object.is : ef;
  function Jn(e, t) {
    if (it(e, t)) return !0;
    if (typeof e != "object" || e === null || typeof t != "object" || t === null) return !1;
    var n = Object.keys(e), r = Object.keys(t);
    if (n.length !== r.length) return !1;
    for (r = 0; r < n.length; r++) {
      var l = n[r];
      if (!M.call(t, l) || !it(e[l], t[l])) return !1;
    }
    return !0;
  }
  function Iu(e) {
    for (; e && e.firstChild; ) e = e.firstChild;
    return e;
  }
  function Ou(e, t) {
    var n = Iu(e);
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
      n = Iu(n);
    }
  }
  function Mu(e, t) {
    return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Mu(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
  }
  function Du() {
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
  function ci(e) {
    var t = e && e.nodeName && e.nodeName.toLowerCase();
    return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
  }
  function tf(e) {
    var t = Du(), n = e.focusedElem, r = e.selectionRange;
    if (t !== n && n && n.ownerDocument && Mu(n.ownerDocument.documentElement, n)) {
      if (r !== null && ci(n)) {
        if (t = r.start, e = r.end, e === void 0 && (e = t), "selectionStart" in n) n.selectionStart = t, n.selectionEnd = Math.min(e, n.value.length);
        else if (e = (t = n.ownerDocument || document) && t.defaultView || window, e.getSelection) {
          e = e.getSelection();
          var l = n.textContent.length, i = Math.min(r.start, l);
          r = r.end === void 0 ? i : Math.min(r.end, l), !e.extend && i > r && (l = r, r = i, i = l), l = Ou(n, i);
          var o = Ou(
            n,
            r
          );
          l && o && (e.rangeCount !== 1 || e.anchorNode !== l.node || e.anchorOffset !== l.offset || e.focusNode !== o.node || e.focusOffset !== o.offset) && (t = t.createRange(), t.setStart(l.node, l.offset), e.removeAllRanges(), i > r ? (e.addRange(t), e.extend(o.node, o.offset)) : (t.setEnd(o.node, o.offset), e.addRange(t)));
        }
      }
      for (t = [], e = n; e = e.parentNode; ) e.nodeType === 1 && t.push({ element: e, left: e.scrollLeft, top: e.scrollTop });
      for (typeof n.focus == "function" && n.focus(), n = 0; n < t.length; n++) e = t[n], e.element.scrollLeft = e.left, e.element.scrollTop = e.top;
    }
  }
  var nf = O && "documentMode" in document && 11 >= document.documentMode, hn = null, fi = null, bn = null, di = !1;
  function Fu(e, t, n) {
    var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
    di || hn == null || hn !== xr(r) || (r = hn, "selectionStart" in r && ci(r) ? r = { start: r.selectionStart, end: r.selectionEnd } : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = { anchorNode: r.anchorNode, anchorOffset: r.anchorOffset, focusNode: r.focusNode, focusOffset: r.focusOffset }), bn && Jn(bn, r) || (bn = r, r = Br(fi, "onSelect"), 0 < r.length && (t = new ni("onSelect", "select", null, t, n), e.push({ event: t, listeners: r }), t.target = hn)));
  }
  function Hr(e, t) {
    var n = {};
    return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
  }
  var vn = { animationend: Hr("Animation", "AnimationEnd"), animationiteration: Hr("Animation", "AnimationIteration"), animationstart: Hr("Animation", "AnimationStart"), transitionend: Hr("Transition", "TransitionEnd") }, pi = {}, Au = {};
  O && (Au = document.createElement("div").style, "AnimationEvent" in window || (delete vn.animationend.animation, delete vn.animationiteration.animation, delete vn.animationstart.animation), "TransitionEvent" in window || delete vn.transitionend.transition);
  function Kr(e) {
    if (pi[e]) return pi[e];
    if (!vn[e]) return e;
    var t = vn[e], n;
    for (n in t) if (t.hasOwnProperty(n) && n in Au) return pi[e] = t[n];
    return e;
  }
  var Uu = Kr("animationend"), $u = Kr("animationiteration"), Hu = Kr("animationstart"), Ku = Kr("transitionend"), Vu = /* @__PURE__ */ new Map(), Bu = "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
  function Ot(e, t) {
    Vu.set(e, t), D(t, [e]);
  }
  for (var mi = 0; mi < Bu.length; mi++) {
    var hi = Bu[mi], rf = hi.toLowerCase(), lf = hi[0].toUpperCase() + hi.slice(1);
    Ot(rf, "on" + lf);
  }
  Ot(Uu, "onAnimationEnd"), Ot($u, "onAnimationIteration"), Ot(Hu, "onAnimationStart"), Ot("dblclick", "onDoubleClick"), Ot("focusin", "onFocus"), Ot("focusout", "onBlur"), Ot(Ku, "onTransitionEnd"), z("onMouseEnter", ["mouseout", "mouseover"]), z("onMouseLeave", ["mouseout", "mouseover"]), z("onPointerEnter", ["pointerout", "pointerover"]), z("onPointerLeave", ["pointerout", "pointerover"]), D("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), D("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), D("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]), D("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), D("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), D("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
  var er = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), of = new Set("cancel close invalid load scroll toggle".split(" ").concat(er));
  function Wu(e, t, n) {
    var r = e.type || "unknown-event";
    e.currentTarget = n, rc(r, t, void 0, e), e.currentTarget = null;
  }
  function Qu(e, t) {
    t = (t & 4) !== 0;
    for (var n = 0; n < e.length; n++) {
      var r = e[n], l = r.event;
      r = r.listeners;
      e: {
        var i = void 0;
        if (t) for (var o = r.length - 1; 0 <= o; o--) {
          var u = r[o], s = u.instance, h = u.currentTarget;
          if (u = u.listener, s !== i && l.isPropagationStopped()) break e;
          Wu(l, u, h), i = s;
        }
        else for (o = 0; o < r.length; o++) {
          if (u = r[o], s = u.instance, h = u.currentTarget, u = u.listener, s !== i && l.isPropagationStopped()) break e;
          Wu(l, u, h), i = s;
        }
      }
    }
    if (Nr) throw e = Ql, Nr = !1, Ql = null, e;
  }
  function le(e, t) {
    var n = t[xi];
    n === void 0 && (n = t[xi] = /* @__PURE__ */ new Set());
    var r = e + "__bubble";
    n.has(r) || (Yu(t, e, 2, !1), n.add(r));
  }
  function vi(e, t, n) {
    var r = 0;
    t && (r |= 4), Yu(n, e, r, t);
  }
  var Vr = "_reactListening" + Math.random().toString(36).slice(2);
  function tr(e) {
    if (!e[Vr]) {
      e[Vr] = !0, P.forEach(function(n) {
        n !== "selectionchange" && (of.has(n) || vi(n, !1, e), vi(n, !0, e));
      });
      var t = e.nodeType === 9 ? e : e.ownerDocument;
      t === null || t[Vr] || (t[Vr] = !0, vi("selectionchange", !1, t));
    }
  }
  function Yu(e, t, n, r) {
    switch (vu(t)) {
      case 1:
        var l = kc;
        break;
      case 4:
        l = wc;
        break;
      default:
        l = bl;
    }
    n = l.bind(null, t, n, e), l = void 0, !Wl || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (l = !0), r ? l !== void 0 ? e.addEventListener(t, n, { capture: !0, passive: l }) : e.addEventListener(t, n, !0) : l !== void 0 ? e.addEventListener(t, n, { passive: l }) : e.addEventListener(t, n, !1);
  }
  function yi(e, t, n, r, l) {
    var i = r;
    if ((t & 1) === 0 && (t & 2) === 0 && r !== null) e: for (; ; ) {
      if (r === null) return;
      var o = r.tag;
      if (o === 3 || o === 4) {
        var u = r.stateNode.containerInfo;
        if (u === l || u.nodeType === 8 && u.parentNode === l) break;
        if (o === 4) for (o = r.return; o !== null; ) {
          var s = o.tag;
          if ((s === 3 || s === 4) && (s = o.stateNode.containerInfo, s === l || s.nodeType === 8 && s.parentNode === l)) return;
          o = o.return;
        }
        for (; u !== null; ) {
          if (o = qt(u), o === null) return;
          if (s = o.tag, s === 5 || s === 6) {
            r = i = o;
            continue e;
          }
          u = u.parentNode;
        }
      }
      r = r.return;
    }
    Jo(function() {
      var h = i, g = Kl(n), k = [];
      e: {
        var v = Vu.get(e);
        if (v !== void 0) {
          var C = ni, L = e;
          switch (e) {
            case "keypress":
              if (Fr(n) === 0) break e;
            case "keydown":
            case "keyup":
              C = Mc;
              break;
            case "focusin":
              L = "focus", C = ii;
              break;
            case "focusout":
              L = "blur", C = ii;
              break;
            case "beforeblur":
            case "afterblur":
              C = ii;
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
              C = ku;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              C = xc;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              C = Ac;
              break;
            case Uu:
            case $u:
            case Hu:
              C = Nc;
              break;
            case Ku:
              C = $c;
              break;
            case "scroll":
              C = Sc;
              break;
            case "wheel":
              C = Kc;
              break;
            case "copy":
            case "cut":
            case "paste":
              C = zc;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              C = Su;
          }
          var T = (t & 4) !== 0, pe = !T && e === "scroll", p = T ? v !== null ? v + "Capture" : null : v;
          T = [];
          for (var a = h, m; a !== null; ) {
            m = a;
            var w = m.stateNode;
            if (m.tag === 5 && w !== null && (m = w, p !== null && (w = Fn(a, p), w != null && T.push(nr(a, w, m)))), pe) break;
            a = a.return;
          }
          0 < T.length && (v = new C(v, L, null, n, g), k.push({ event: v, listeners: T }));
        }
      }
      if ((t & 7) === 0) {
        e: {
          if (v = e === "mouseover" || e === "pointerover", C = e === "mouseout" || e === "pointerout", v && n !== Hl && (L = n.relatedTarget || n.fromElement) && (qt(L) || L[wt])) break e;
          if ((C || v) && (v = g.window === g ? g : (v = g.ownerDocument) ? v.defaultView || v.parentWindow : window, C ? (L = n.relatedTarget || n.toElement, C = h, L = L ? qt(L) : null, L !== null && (pe = Xt(L), L !== pe || L.tag !== 5 && L.tag !== 6) && (L = null)) : (C = null, L = h), C !== L)) {
            if (T = ku, w = "onMouseLeave", p = "onMouseEnter", a = "mouse", (e === "pointerout" || e === "pointerover") && (T = Su, w = "onPointerLeave", p = "onPointerEnter", a = "pointer"), pe = C == null ? v : kn(C), m = L == null ? v : kn(L), v = new T(w, a + "leave", C, n, g), v.target = pe, v.relatedTarget = m, w = null, qt(g) === h && (T = new T(p, a + "enter", L, n, g), T.target = m, T.relatedTarget = pe, w = T), pe = w, C && L) t: {
              for (T = C, p = L, a = 0, m = T; m; m = yn(m)) a++;
              for (m = 0, w = p; w; w = yn(w)) m++;
              for (; 0 < a - m; ) T = yn(T), a--;
              for (; 0 < m - a; ) p = yn(p), m--;
              for (; a--; ) {
                if (T === p || p !== null && T === p.alternate) break t;
                T = yn(T), p = yn(p);
              }
              T = null;
            }
            else T = null;
            C !== null && Gu(k, v, C, T, !1), L !== null && pe !== null && Gu(k, pe, L, T, !0);
          }
        }
        e: {
          if (v = h ? kn(h) : window, C = v.nodeName && v.nodeName.toLowerCase(), C === "select" || C === "input" && v.type === "file") var R = Xc;
          else if (Pu(v)) if (Lu) R = bc;
          else {
            R = Zc;
            var j = qc;
          }
          else (C = v.nodeName) && C.toLowerCase() === "input" && (v.type === "checkbox" || v.type === "radio") && (R = Jc);
          if (R && (R = R(e, h))) {
            zu(k, R, n, g);
            break e;
          }
          j && j(e, v, h), e === "focusout" && (j = v._wrapperState) && j.controlled && v.type === "number" && Dl(v, "number", v.value);
        }
        switch (j = h ? kn(h) : window, e) {
          case "focusin":
            (Pu(j) || j.contentEditable === "true") && (hn = j, fi = h, bn = null);
            break;
          case "focusout":
            bn = fi = hn = null;
            break;
          case "mousedown":
            di = !0;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            di = !1, Fu(k, n, g);
            break;
          case "selectionchange":
            if (nf) break;
          case "keydown":
          case "keyup":
            Fu(k, n, g);
        }
        var I;
        if (ui) e: {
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
        else mn ? _u(e, n) && ($ = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && ($ = "onCompositionStart");
        $ && (Eu && n.locale !== "ko" && (mn || $ !== "onCompositionStart" ? $ === "onCompositionEnd" && mn && (I = yu()) : (It = g, ti = "value" in It ? It.value : It.textContent, mn = !0)), j = Br(h, $), 0 < j.length && ($ = new wu($, e, null, n, g), k.push({ event: $, listeners: j }), I ? $.data = I : (I = Nu(n), I !== null && ($.data = I)))), (I = Bc ? Wc(e, n) : Qc(e, n)) && (h = Br(h, "onBeforeInput"), 0 < h.length && (g = new wu("onBeforeInput", "beforeinput", null, n, g), k.push({ event: g, listeners: h }), g.data = I));
      }
      Qu(k, t);
    });
  }
  function nr(e, t, n) {
    return { instance: e, listener: t, currentTarget: n };
  }
  function Br(e, t) {
    for (var n = t + "Capture", r = []; e !== null; ) {
      var l = e, i = l.stateNode;
      l.tag === 5 && i !== null && (l = i, i = Fn(e, n), i != null && r.unshift(nr(e, i, l)), i = Fn(e, t), i != null && r.push(nr(e, i, l))), e = e.return;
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
  function Gu(e, t, n, r, l) {
    for (var i = t._reactName, o = []; n !== null && n !== r; ) {
      var u = n, s = u.alternate, h = u.stateNode;
      if (s !== null && s === r) break;
      u.tag === 5 && h !== null && (u = h, l ? (s = Fn(n, i), s != null && o.unshift(nr(n, s, u))) : l || (s = Fn(n, i), s != null && o.push(nr(n, s, u)))), n = n.return;
    }
    o.length !== 0 && e.push({ event: t, listeners: o });
  }
  var uf = /\r\n?/g, sf = /\u0000|\uFFFD/g;
  function Xu(e) {
    return (typeof e == "string" ? e : "" + e).replace(uf, `
`).replace(sf, "");
  }
  function Wr(e, t, n) {
    if (t = Xu(t), Xu(e) !== t && n) throw Error(d(425));
  }
  function Qr() {
  }
  var gi = null, ki = null;
  function wi(e, t) {
    return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
  }
  var Si = typeof setTimeout == "function" ? setTimeout : void 0, af = typeof clearTimeout == "function" ? clearTimeout : void 0, qu = typeof Promise == "function" ? Promise : void 0, cf = typeof queueMicrotask == "function" ? queueMicrotask : typeof qu < "u" ? function(e) {
    return qu.resolve(null).then(e).catch(ff);
  } : Si;
  function ff(e) {
    setTimeout(function() {
      throw e;
    });
  }
  function Ei(e, t) {
    var n = t, r = 0;
    do {
      var l = n.nextSibling;
      if (e.removeChild(n), l && l.nodeType === 8) if (n = l.data, n === "/$") {
        if (r === 0) {
          e.removeChild(l), Qn(t);
          return;
        }
        r--;
      } else n !== "$" && n !== "$?" && n !== "$!" || r++;
      n = l;
    } while (n);
    Qn(t);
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
  function Zu(e) {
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
  var gn = Math.random().toString(36).slice(2), ht = "__reactFiber$" + gn, rr = "__reactProps$" + gn, wt = "__reactContainer$" + gn, xi = "__reactEvents$" + gn, df = "__reactListeners$" + gn, pf = "__reactHandles$" + gn;
  function qt(e) {
    var t = e[ht];
    if (t) return t;
    for (var n = e.parentNode; n; ) {
      if (t = n[wt] || n[ht]) {
        if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = Zu(e); e !== null; ) {
          if (n = e[ht]) return n;
          e = Zu(e);
        }
        return t;
      }
      e = n, n = e.parentNode;
    }
    return null;
  }
  function lr(e) {
    return e = e[ht] || e[wt], !e || e.tag !== 5 && e.tag !== 6 && e.tag !== 13 && e.tag !== 3 ? null : e;
  }
  function kn(e) {
    if (e.tag === 5 || e.tag === 6) return e.stateNode;
    throw Error(d(33));
  }
  function Yr(e) {
    return e[rr] || null;
  }
  var Ci = [], wn = -1;
  function Dt(e) {
    return { current: e };
  }
  function ie(e) {
    0 > wn || (e.current = Ci[wn], Ci[wn] = null, wn--);
  }
  function re(e, t) {
    wn++, Ci[wn] = e.current, e.current = t;
  }
  var Ft = {}, Ne = Dt(Ft), De = Dt(!1), Zt = Ft;
  function Sn(e, t) {
    var n = e.type.contextTypes;
    if (!n) return Ft;
    var r = e.stateNode;
    if (r && r.__reactInternalMemoizedUnmaskedChildContext === t) return r.__reactInternalMemoizedMaskedChildContext;
    var l = {}, i;
    for (i in n) l[i] = t[i];
    return r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = t, e.__reactInternalMemoizedMaskedChildContext = l), l;
  }
  function Fe(e) {
    return e = e.childContextTypes, e != null;
  }
  function Gr() {
    ie(De), ie(Ne);
  }
  function Ju(e, t, n) {
    if (Ne.current !== Ft) throw Error(d(168));
    re(Ne, t), re(De, n);
  }
  function bu(e, t, n) {
    var r = e.stateNode;
    if (t = t.childContextTypes, typeof r.getChildContext != "function") return n;
    r = r.getChildContext();
    for (var l in r) if (!(l in t)) throw Error(d(108, ne(e) || "Unknown", l));
    return N({}, n, r);
  }
  function Xr(e) {
    return e = (e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext || Ft, Zt = Ne.current, re(Ne, e), re(De, De.current), !0;
  }
  function es(e, t, n) {
    var r = e.stateNode;
    if (!r) throw Error(d(169));
    n ? (e = bu(e, t, Zt), r.__reactInternalMemoizedMergedChildContext = e, ie(De), ie(Ne), re(Ne, e)) : ie(De), re(De, n);
  }
  var St = null, qr = !1, _i = !1;
  function ts(e) {
    St === null ? St = [e] : St.push(e);
  }
  function mf(e) {
    qr = !0, ts(e);
  }
  function At() {
    if (!_i && St !== null) {
      _i = !0;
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
        throw St !== null && (St = St.slice(e + 1)), ru(Yl, At), l;
      } finally {
        ee = t, _i = !1;
      }
    }
    return null;
  }
  var En = [], xn = 0, Zr = null, Jr = 0, qe = [], Ze = 0, Jt = null, Et = 1, xt = "";
  function bt(e, t) {
    En[xn++] = Jr, En[xn++] = Zr, Zr = e, Jr = t;
  }
  function ns(e, t, n) {
    qe[Ze++] = Et, qe[Ze++] = xt, qe[Ze++] = Jt, Jt = e;
    var r = Et;
    e = xt;
    var l = 32 - lt(r) - 1;
    r &= ~(1 << l), n += 1;
    var i = 32 - lt(t) + l;
    if (30 < i) {
      var o = l - l % 5;
      i = (r & (1 << o) - 1).toString(32), r >>= o, l -= o, Et = 1 << 32 - lt(t) + l | n << l | r, xt = i + e;
    } else Et = 1 << i | n << l | r, xt = e;
  }
  function Ni(e) {
    e.return !== null && (bt(e, 1), ns(e, 1, 0));
  }
  function Pi(e) {
    for (; e === Zr; ) Zr = En[--xn], En[xn] = null, Jr = En[--xn], En[xn] = null;
    for (; e === Jt; ) Jt = qe[--Ze], qe[Ze] = null, xt = qe[--Ze], qe[Ze] = null, Et = qe[--Ze], qe[Ze] = null;
  }
  var Qe = null, Ye = null, ue = !1, ot = null;
  function rs(e, t) {
    var n = tt(5, null, null, 0);
    n.elementType = "DELETED", n.stateNode = t, n.return = e, t = e.deletions, t === null ? (e.deletions = [n], e.flags |= 16) : t.push(n);
  }
  function ls(e, t) {
    switch (e.tag) {
      case 5:
        var n = e.type;
        return t = t.nodeType !== 1 || n.toLowerCase() !== t.nodeName.toLowerCase() ? null : t, t !== null ? (e.stateNode = t, Qe = e, Ye = Mt(t.firstChild), !0) : !1;
      case 6:
        return t = e.pendingProps === "" || t.nodeType !== 3 ? null : t, t !== null ? (e.stateNode = t, Qe = e, Ye = null, !0) : !1;
      case 13:
        return t = t.nodeType !== 8 ? null : t, t !== null ? (n = Jt !== null ? { id: Et, overflow: xt } : null, e.memoizedState = { dehydrated: t, treeContext: n, retryLane: 1073741824 }, n = tt(18, null, null, 0), n.stateNode = t, n.return = e, e.child = n, Qe = e, Ye = null, !0) : !1;
      default:
        return !1;
    }
  }
  function zi(e) {
    return (e.mode & 1) !== 0 && (e.flags & 128) === 0;
  }
  function Li(e) {
    if (ue) {
      var t = Ye;
      if (t) {
        var n = t;
        if (!ls(e, t)) {
          if (zi(e)) throw Error(d(418));
          t = Mt(n.nextSibling);
          var r = Qe;
          t && ls(e, t) ? rs(r, n) : (e.flags = e.flags & -4097 | 2, ue = !1, Qe = e);
        }
      } else {
        if (zi(e)) throw Error(d(418));
        e.flags = e.flags & -4097 | 2, ue = !1, Qe = e;
      }
    }
  }
  function is(e) {
    for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13; ) e = e.return;
    Qe = e;
  }
  function br(e) {
    if (e !== Qe) return !1;
    if (!ue) return is(e), ue = !0, !1;
    var t;
    if ((t = e.tag !== 3) && !(t = e.tag !== 5) && (t = e.type, t = t !== "head" && t !== "body" && !wi(e.type, e.memoizedProps)), t && (t = Ye)) {
      if (zi(e)) throw os(), Error(d(418));
      for (; t; ) rs(e, t), t = Mt(t.nextSibling);
    }
    if (is(e), e.tag === 13) {
      if (e = e.memoizedState, e = e !== null ? e.dehydrated : null, !e) throw Error(d(317));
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
  function os() {
    for (var e = Ye; e; ) e = Mt(e.nextSibling);
  }
  function Cn() {
    Ye = Qe = null, ue = !1;
  }
  function Ti(e) {
    ot === null ? ot = [e] : ot.push(e);
  }
  var hf = _e.ReactCurrentBatchConfig;
  function ir(e, t, n) {
    if (e = n.ref, e !== null && typeof e != "function" && typeof e != "object") {
      if (n._owner) {
        if (n = n._owner, n) {
          if (n.tag !== 1) throw Error(d(309));
          var r = n.stateNode;
        }
        if (!r) throw Error(d(147, e));
        var l = r, i = "" + e;
        return t !== null && t.ref !== null && typeof t.ref == "function" && t.ref._stringRef === i ? t.ref : (t = function(o) {
          var u = l.refs;
          o === null ? delete u[i] : u[i] = o;
        }, t._stringRef = i, t);
      }
      if (typeof e != "string") throw Error(d(284));
      if (!n._owner) throw Error(d(290, e));
    }
    return e;
  }
  function el(e, t) {
    throw e = Object.prototype.toString.call(t), Error(d(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e));
  }
  function us(e) {
    var t = e._init;
    return t(e._payload);
  }
  function ss(e) {
    function t(p, a) {
      if (e) {
        var m = p.deletions;
        m === null ? (p.deletions = [a], p.flags |= 16) : m.push(a);
      }
    }
    function n(p, a) {
      if (!e) return null;
      for (; a !== null; ) t(p, a), a = a.sibling;
      return null;
    }
    function r(p, a) {
      for (p = /* @__PURE__ */ new Map(); a !== null; ) a.key !== null ? p.set(a.key, a) : p.set(a.index, a), a = a.sibling;
      return p;
    }
    function l(p, a) {
      return p = Qt(p, a), p.index = 0, p.sibling = null, p;
    }
    function i(p, a, m) {
      return p.index = m, e ? (m = p.alternate, m !== null ? (m = m.index, m < a ? (p.flags |= 2, a) : m) : (p.flags |= 2, a)) : (p.flags |= 1048576, a);
    }
    function o(p) {
      return e && p.alternate === null && (p.flags |= 2), p;
    }
    function u(p, a, m, w) {
      return a === null || a.tag !== 6 ? (a = Eo(m, p.mode, w), a.return = p, a) : (a = l(a, m), a.return = p, a);
    }
    function s(p, a, m, w) {
      var R = m.type;
      return R === Oe ? g(p, a, m.props.children, w, m.key) : a !== null && (a.elementType === R || typeof R == "object" && R !== null && R.$$typeof === Me && us(R) === a.type) ? (w = l(a, m.props), w.ref = ir(p, a, m), w.return = p, w) : (w = Cl(m.type, m.key, m.props, null, p.mode, w), w.ref = ir(p, a, m), w.return = p, w);
    }
    function h(p, a, m, w) {
      return a === null || a.tag !== 4 || a.stateNode.containerInfo !== m.containerInfo || a.stateNode.implementation !== m.implementation ? (a = xo(m, p.mode, w), a.return = p, a) : (a = l(a, m.children || []), a.return = p, a);
    }
    function g(p, a, m, w, R) {
      return a === null || a.tag !== 7 ? (a = sn(m, p.mode, w, R), a.return = p, a) : (a = l(a, m), a.return = p, a);
    }
    function k(p, a, m) {
      if (typeof a == "string" && a !== "" || typeof a == "number") return a = Eo("" + a, p.mode, m), a.return = p, a;
      if (typeof a == "object" && a !== null) {
        switch (a.$$typeof) {
          case nt:
            return m = Cl(a.type, a.key, a.props, null, p.mode, m), m.ref = ir(p, null, a), m.return = p, m;
          case Re:
            return a = xo(a, p.mode, m), a.return = p, a;
          case Me:
            var w = a._init;
            return k(p, w(a._payload), m);
        }
        if (On(a) || F(a)) return a = sn(a, p.mode, m, null), a.return = p, a;
        el(p, a);
      }
      return null;
    }
    function v(p, a, m, w) {
      var R = a !== null ? a.key : null;
      if (typeof m == "string" && m !== "" || typeof m == "number") return R !== null ? null : u(p, a, "" + m, w);
      if (typeof m == "object" && m !== null) {
        switch (m.$$typeof) {
          case nt:
            return m.key === R ? s(p, a, m, w) : null;
          case Re:
            return m.key === R ? h(p, a, m, w) : null;
          case Me:
            return R = m._init, v(
              p,
              a,
              R(m._payload),
              w
            );
        }
        if (On(m) || F(m)) return R !== null ? null : g(p, a, m, w, null);
        el(p, m);
      }
      return null;
    }
    function C(p, a, m, w, R) {
      if (typeof w == "string" && w !== "" || typeof w == "number") return p = p.get(m) || null, u(a, p, "" + w, R);
      if (typeof w == "object" && w !== null) {
        switch (w.$$typeof) {
          case nt:
            return p = p.get(w.key === null ? m : w.key) || null, s(a, p, w, R);
          case Re:
            return p = p.get(w.key === null ? m : w.key) || null, h(a, p, w, R);
          case Me:
            var j = w._init;
            return C(p, a, m, j(w._payload), R);
        }
        if (On(w) || F(w)) return p = p.get(m) || null, g(a, p, w, R, null);
        el(a, w);
      }
      return null;
    }
    function L(p, a, m, w) {
      for (var R = null, j = null, I = a, $ = a = 0, ke = null; I !== null && $ < m.length; $++) {
        I.index > $ ? (ke = I, I = null) : ke = I.sibling;
        var Z = v(p, I, m[$], w);
        if (Z === null) {
          I === null && (I = ke);
          break;
        }
        e && I && Z.alternate === null && t(p, I), a = i(Z, a, $), j === null ? R = Z : j.sibling = Z, j = Z, I = ke;
      }
      if ($ === m.length) return n(p, I), ue && bt(p, $), R;
      if (I === null) {
        for (; $ < m.length; $++) I = k(p, m[$], w), I !== null && (a = i(I, a, $), j === null ? R = I : j.sibling = I, j = I);
        return ue && bt(p, $), R;
      }
      for (I = r(p, I); $ < m.length; $++) ke = C(I, p, $, m[$], w), ke !== null && (e && ke.alternate !== null && I.delete(ke.key === null ? $ : ke.key), a = i(ke, a, $), j === null ? R = ke : j.sibling = ke, j = ke);
      return e && I.forEach(function(Yt) {
        return t(p, Yt);
      }), ue && bt(p, $), R;
    }
    function T(p, a, m, w) {
      var R = F(m);
      if (typeof R != "function") throw Error(d(150));
      if (m = R.call(m), m == null) throw Error(d(151));
      for (var j = R = null, I = a, $ = a = 0, ke = null, Z = m.next(); I !== null && !Z.done; $++, Z = m.next()) {
        I.index > $ ? (ke = I, I = null) : ke = I.sibling;
        var Yt = v(p, I, Z.value, w);
        if (Yt === null) {
          I === null && (I = ke);
          break;
        }
        e && I && Yt.alternate === null && t(p, I), a = i(Yt, a, $), j === null ? R = Yt : j.sibling = Yt, j = Yt, I = ke;
      }
      if (Z.done) return n(
        p,
        I
      ), ue && bt(p, $), R;
      if (I === null) {
        for (; !Z.done; $++, Z = m.next()) Z = k(p, Z.value, w), Z !== null && (a = i(Z, a, $), j === null ? R = Z : j.sibling = Z, j = Z);
        return ue && bt(p, $), R;
      }
      for (I = r(p, I); !Z.done; $++, Z = m.next()) Z = C(I, p, $, Z.value, w), Z !== null && (e && Z.alternate !== null && I.delete(Z.key === null ? $ : Z.key), a = i(Z, a, $), j === null ? R = Z : j.sibling = Z, j = Z);
      return e && I.forEach(function(Gf) {
        return t(p, Gf);
      }), ue && bt(p, $), R;
    }
    function pe(p, a, m, w) {
      if (typeof m == "object" && m !== null && m.type === Oe && m.key === null && (m = m.props.children), typeof m == "object" && m !== null) {
        switch (m.$$typeof) {
          case nt:
            e: {
              for (var R = m.key, j = a; j !== null; ) {
                if (j.key === R) {
                  if (R = m.type, R === Oe) {
                    if (j.tag === 7) {
                      n(p, j.sibling), a = l(j, m.props.children), a.return = p, p = a;
                      break e;
                    }
                  } else if (j.elementType === R || typeof R == "object" && R !== null && R.$$typeof === Me && us(R) === j.type) {
                    n(p, j.sibling), a = l(j, m.props), a.ref = ir(p, j, m), a.return = p, p = a;
                    break e;
                  }
                  n(p, j);
                  break;
                } else t(p, j);
                j = j.sibling;
              }
              m.type === Oe ? (a = sn(m.props.children, p.mode, w, m.key), a.return = p, p = a) : (w = Cl(m.type, m.key, m.props, null, p.mode, w), w.ref = ir(p, a, m), w.return = p, p = w);
            }
            return o(p);
          case Re:
            e: {
              for (j = m.key; a !== null; ) {
                if (a.key === j) if (a.tag === 4 && a.stateNode.containerInfo === m.containerInfo && a.stateNode.implementation === m.implementation) {
                  n(p, a.sibling), a = l(a, m.children || []), a.return = p, p = a;
                  break e;
                } else {
                  n(p, a);
                  break;
                }
                else t(p, a);
                a = a.sibling;
              }
              a = xo(m, p.mode, w), a.return = p, p = a;
            }
            return o(p);
          case Me:
            return j = m._init, pe(p, a, j(m._payload), w);
        }
        if (On(m)) return L(p, a, m, w);
        if (F(m)) return T(p, a, m, w);
        el(p, m);
      }
      return typeof m == "string" && m !== "" || typeof m == "number" ? (m = "" + m, a !== null && a.tag === 6 ? (n(p, a.sibling), a = l(a, m), a.return = p, p = a) : (n(p, a), a = Eo(m, p.mode, w), a.return = p, p = a), o(p)) : n(p, a);
    }
    return pe;
  }
  var _n = ss(!0), as = ss(!1), tl = Dt(null), nl = null, Nn = null, Ri = null;
  function ji() {
    Ri = Nn = nl = null;
  }
  function Ii(e) {
    var t = tl.current;
    ie(tl), e._currentValue = t;
  }
  function Oi(e, t, n) {
    for (; e !== null; ) {
      var r = e.alternate;
      if ((e.childLanes & t) !== t ? (e.childLanes |= t, r !== null && (r.childLanes |= t)) : r !== null && (r.childLanes & t) !== t && (r.childLanes |= t), e === n) break;
      e = e.return;
    }
  }
  function Pn(e, t) {
    nl = e, Ri = Nn = null, e = e.dependencies, e !== null && e.firstContext !== null && ((e.lanes & t) !== 0 && (Ae = !0), e.firstContext = null);
  }
  function Je(e) {
    var t = e._currentValue;
    if (Ri !== e) if (e = { context: e, memoizedValue: t, next: null }, Nn === null) {
      if (nl === null) throw Error(d(308));
      Nn = e, nl.dependencies = { lanes: 0, firstContext: e };
    } else Nn = Nn.next = e;
    return t;
  }
  var en = null;
  function Mi(e) {
    en === null ? en = [e] : en.push(e);
  }
  function cs(e, t, n, r) {
    var l = t.interleaved;
    return l === null ? (n.next = n, Mi(t)) : (n.next = l.next, l.next = n), t.interleaved = n, Ct(e, r);
  }
  function Ct(e, t) {
    e.lanes |= t;
    var n = e.alternate;
    for (n !== null && (n.lanes |= t), n = e, e = e.return; e !== null; ) e.childLanes |= t, n = e.alternate, n !== null && (n.childLanes |= t), n = e, e = e.return;
    return n.tag === 3 ? n.stateNode : null;
  }
  var Ut = !1;
  function Di(e) {
    e.updateQueue = { baseState: e.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null, interleaved: null, lanes: 0 }, effects: null };
  }
  function fs(e, t) {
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
    return l = r.interleaved, l === null ? (t.next = t, Mi(r)) : (t.next = l.next, l.next = t), r.interleaved = t, Ct(e, n);
  }
  function rl(e, t, n) {
    if (t = t.updateQueue, t !== null && (t = t.shared, (n & 4194240) !== 0)) {
      var r = t.lanes;
      r &= e.pendingLanes, n |= r, t.lanes = n, ql(e, n);
    }
  }
  function ds(e, t) {
    var n = e.updateQueue, r = e.alternate;
    if (r !== null && (r = r.updateQueue, n === r)) {
      var l = null, i = null;
      if (n = n.firstBaseUpdate, n !== null) {
        do {
          var o = { eventTime: n.eventTime, lane: n.lane, tag: n.tag, payload: n.payload, callback: n.callback, next: null };
          i === null ? l = i = o : i = i.next = o, n = n.next;
        } while (n !== null);
        i === null ? l = i = t : i = i.next = t;
      } else l = i = t;
      n = { baseState: r.baseState, firstBaseUpdate: l, lastBaseUpdate: i, shared: r.shared, effects: r.effects }, e.updateQueue = n;
      return;
    }
    e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
  }
  function ll(e, t, n, r) {
    var l = e.updateQueue;
    Ut = !1;
    var i = l.firstBaseUpdate, o = l.lastBaseUpdate, u = l.shared.pending;
    if (u !== null) {
      l.shared.pending = null;
      var s = u, h = s.next;
      s.next = null, o === null ? i = h : o.next = h, o = s;
      var g = e.alternate;
      g !== null && (g = g.updateQueue, u = g.lastBaseUpdate, u !== o && (u === null ? g.firstBaseUpdate = h : u.next = h, g.lastBaseUpdate = s));
    }
    if (i !== null) {
      var k = l.baseState;
      o = 0, g = h = s = null, u = i;
      do {
        var v = u.lane, C = u.eventTime;
        if ((r & v) === v) {
          g !== null && (g = g.next = {
            eventTime: C,
            lane: 0,
            tag: u.tag,
            payload: u.payload,
            callback: u.callback,
            next: null
          });
          e: {
            var L = e, T = u;
            switch (v = t, C = n, T.tag) {
              case 1:
                if (L = T.payload, typeof L == "function") {
                  k = L.call(C, k, v);
                  break e;
                }
                k = L;
                break e;
              case 3:
                L.flags = L.flags & -65537 | 128;
              case 0:
                if (L = T.payload, v = typeof L == "function" ? L.call(C, k, v) : L, v == null) break e;
                k = N({}, k, v);
                break e;
              case 2:
                Ut = !0;
            }
          }
          u.callback !== null && u.lane !== 0 && (e.flags |= 64, v = l.effects, v === null ? l.effects = [u] : v.push(u));
        } else C = { eventTime: C, lane: v, tag: u.tag, payload: u.payload, callback: u.callback, next: null }, g === null ? (h = g = C, s = k) : g = g.next = C, o |= v;
        if (u = u.next, u === null) {
          if (u = l.shared.pending, u === null) break;
          v = u, u = v.next, v.next = null, l.lastBaseUpdate = v, l.shared.pending = null;
        }
      } while (!0);
      if (g === null && (s = k), l.baseState = s, l.firstBaseUpdate = h, l.lastBaseUpdate = g, t = l.shared.interleaved, t !== null) {
        l = t;
        do
          o |= l.lane, l = l.next;
        while (l !== t);
      } else i === null && (l.shared.lanes = 0);
      rn |= o, e.lanes = o, e.memoizedState = k;
    }
  }
  function ps(e, t, n) {
    if (e = t.effects, t.effects = null, e !== null) for (t = 0; t < e.length; t++) {
      var r = e[t], l = r.callback;
      if (l !== null) {
        if (r.callback = null, r = n, typeof l != "function") throw Error(d(191, l));
        l.call(r);
      }
    }
  }
  var or = {}, vt = Dt(or), ur = Dt(or), sr = Dt(or);
  function tn(e) {
    if (e === or) throw Error(d(174));
    return e;
  }
  function Fi(e, t) {
    switch (re(sr, t), re(ur, e), re(vt, or), e = t.nodeType, e) {
      case 9:
      case 11:
        t = (t = t.documentElement) ? t.namespaceURI : Al(null, "");
        break;
      default:
        e = e === 8 ? t.parentNode : t, t = e.namespaceURI || null, e = e.tagName, t = Al(t, e);
    }
    ie(vt), re(vt, t);
  }
  function zn() {
    ie(vt), ie(ur), ie(sr);
  }
  function ms(e) {
    tn(sr.current);
    var t = tn(vt.current), n = Al(t, e.type);
    t !== n && (re(ur, e), re(vt, n));
  }
  function Ai(e) {
    ur.current === e && (ie(vt), ie(ur));
  }
  var se = Dt(0);
  function il(e) {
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
  var Ui = [];
  function $i() {
    for (var e = 0; e < Ui.length; e++) Ui[e]._workInProgressVersionPrimary = null;
    Ui.length = 0;
  }
  var ol = _e.ReactCurrentDispatcher, Hi = _e.ReactCurrentBatchConfig, nn = 0, ae = null, he = null, ye = null, ul = !1, ar = !1, cr = 0, vf = 0;
  function Pe() {
    throw Error(d(321));
  }
  function Ki(e, t) {
    if (t === null) return !1;
    for (var n = 0; n < t.length && n < e.length; n++) if (!it(e[n], t[n])) return !1;
    return !0;
  }
  function Vi(e, t, n, r, l, i) {
    if (nn = i, ae = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, ol.current = e === null || e.memoizedState === null ? wf : Sf, e = n(r, l), ar) {
      i = 0;
      do {
        if (ar = !1, cr = 0, 25 <= i) throw Error(d(301));
        i += 1, ye = he = null, t.updateQueue = null, ol.current = Ef, e = n(r, l);
      } while (ar);
    }
    if (ol.current = cl, t = he !== null && he.next !== null, nn = 0, ye = he = ae = null, ul = !1, t) throw Error(d(300));
    return e;
  }
  function Bi() {
    var e = cr !== 0;
    return cr = 0, e;
  }
  function yt() {
    var e = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
    return ye === null ? ae.memoizedState = ye = e : ye = ye.next = e, ye;
  }
  function be() {
    if (he === null) {
      var e = ae.alternate;
      e = e !== null ? e.memoizedState : null;
    } else e = he.next;
    var t = ye === null ? ae.memoizedState : ye.next;
    if (t !== null) ye = t, he = e;
    else {
      if (e === null) throw Error(d(310));
      he = e, e = { memoizedState: he.memoizedState, baseState: he.baseState, baseQueue: he.baseQueue, queue: he.queue, next: null }, ye === null ? ae.memoizedState = ye = e : ye = ye.next = e;
    }
    return ye;
  }
  function fr(e, t) {
    return typeof t == "function" ? t(e) : t;
  }
  function Wi(e) {
    var t = be(), n = t.queue;
    if (n === null) throw Error(d(311));
    n.lastRenderedReducer = e;
    var r = he, l = r.baseQueue, i = n.pending;
    if (i !== null) {
      if (l !== null) {
        var o = l.next;
        l.next = i.next, i.next = o;
      }
      r.baseQueue = l = i, n.pending = null;
    }
    if (l !== null) {
      i = l.next, r = r.baseState;
      var u = o = null, s = null, h = i;
      do {
        var g = h.lane;
        if ((nn & g) === g) s !== null && (s = s.next = { lane: 0, action: h.action, hasEagerState: h.hasEagerState, eagerState: h.eagerState, next: null }), r = h.hasEagerState ? h.eagerState : e(r, h.action);
        else {
          var k = {
            lane: g,
            action: h.action,
            hasEagerState: h.hasEagerState,
            eagerState: h.eagerState,
            next: null
          };
          s === null ? (u = s = k, o = r) : s = s.next = k, ae.lanes |= g, rn |= g;
        }
        h = h.next;
      } while (h !== null && h !== i);
      s === null ? o = r : s.next = u, it(r, t.memoizedState) || (Ae = !0), t.memoizedState = r, t.baseState = o, t.baseQueue = s, n.lastRenderedState = r;
    }
    if (e = n.interleaved, e !== null) {
      l = e;
      do
        i = l.lane, ae.lanes |= i, rn |= i, l = l.next;
      while (l !== e);
    } else l === null && (n.lanes = 0);
    return [t.memoizedState, n.dispatch];
  }
  function Qi(e) {
    var t = be(), n = t.queue;
    if (n === null) throw Error(d(311));
    n.lastRenderedReducer = e;
    var r = n.dispatch, l = n.pending, i = t.memoizedState;
    if (l !== null) {
      n.pending = null;
      var o = l = l.next;
      do
        i = e(i, o.action), o = o.next;
      while (o !== l);
      it(i, t.memoizedState) || (Ae = !0), t.memoizedState = i, t.baseQueue === null && (t.baseState = i), n.lastRenderedState = i;
    }
    return [i, r];
  }
  function hs() {
  }
  function vs(e, t) {
    var n = ae, r = be(), l = t(), i = !it(r.memoizedState, l);
    if (i && (r.memoizedState = l, Ae = !0), r = r.queue, Yi(ks.bind(null, n, r, e), [e]), r.getSnapshot !== t || i || ye !== null && ye.memoizedState.tag & 1) {
      if (n.flags |= 2048, dr(9, gs.bind(null, n, r, l, t), void 0, null), ge === null) throw Error(d(349));
      (nn & 30) !== 0 || ys(n, t, l);
    }
    return l;
  }
  function ys(e, t, n) {
    e.flags |= 16384, e = { getSnapshot: t, value: n }, t = ae.updateQueue, t === null ? (t = { lastEffect: null, stores: null }, ae.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
  }
  function gs(e, t, n, r) {
    t.value = n, t.getSnapshot = r, ws(t) && Ss(e);
  }
  function ks(e, t, n) {
    return n(function() {
      ws(t) && Ss(e);
    });
  }
  function ws(e) {
    var t = e.getSnapshot;
    e = e.value;
    try {
      var n = t();
      return !it(e, n);
    } catch {
      return !0;
    }
  }
  function Ss(e) {
    var t = Ct(e, 1);
    t !== null && ct(t, e, 1, -1);
  }
  function Es(e) {
    var t = yt();
    return typeof e == "function" && (e = e()), t.memoizedState = t.baseState = e, e = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: fr, lastRenderedState: e }, t.queue = e, e = e.dispatch = kf.bind(null, ae, e), [t.memoizedState, e];
  }
  function dr(e, t, n, r) {
    return e = { tag: e, create: t, destroy: n, deps: r, next: null }, t = ae.updateQueue, t === null ? (t = { lastEffect: null, stores: null }, ae.updateQueue = t, t.lastEffect = e.next = e) : (n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e)), e;
  }
  function xs() {
    return be().memoizedState;
  }
  function sl(e, t, n, r) {
    var l = yt();
    ae.flags |= e, l.memoizedState = dr(1 | t, n, void 0, r === void 0 ? null : r);
  }
  function al(e, t, n, r) {
    var l = be();
    r = r === void 0 ? null : r;
    var i = void 0;
    if (he !== null) {
      var o = he.memoizedState;
      if (i = o.destroy, r !== null && Ki(r, o.deps)) {
        l.memoizedState = dr(t, n, i, r);
        return;
      }
    }
    ae.flags |= e, l.memoizedState = dr(1 | t, n, i, r);
  }
  function Cs(e, t) {
    return sl(8390656, 8, e, t);
  }
  function Yi(e, t) {
    return al(2048, 8, e, t);
  }
  function _s(e, t) {
    return al(4, 2, e, t);
  }
  function Ns(e, t) {
    return al(4, 4, e, t);
  }
  function Ps(e, t) {
    if (typeof t == "function") return e = e(), t(e), function() {
      t(null);
    };
    if (t != null) return e = e(), t.current = e, function() {
      t.current = null;
    };
  }
  function zs(e, t, n) {
    return n = n != null ? n.concat([e]) : null, al(4, 4, Ps.bind(null, t, e), n);
  }
  function Gi() {
  }
  function Ls(e, t) {
    var n = be();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return r !== null && t !== null && Ki(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
  }
  function Ts(e, t) {
    var n = be();
    t = t === void 0 ? null : t;
    var r = n.memoizedState;
    return r !== null && t !== null && Ki(t, r[1]) ? r[0] : (e = e(), n.memoizedState = [e, t], e);
  }
  function Rs(e, t, n) {
    return (nn & 21) === 0 ? (e.baseState && (e.baseState = !1, Ae = !0), e.memoizedState = n) : (it(n, t) || (n = uu(), ae.lanes |= n, rn |= n, e.baseState = !0), t);
  }
  function yf(e, t) {
    var n = ee;
    ee = n !== 0 && 4 > n ? n : 4, e(!0);
    var r = Hi.transition;
    Hi.transition = {};
    try {
      e(!1), t();
    } finally {
      ee = n, Hi.transition = r;
    }
  }
  function js() {
    return be().memoizedState;
  }
  function gf(e, t, n) {
    var r = Bt(e);
    if (n = { lane: r, action: n, hasEagerState: !1, eagerState: null, next: null }, Is(e)) Os(t, n);
    else if (n = cs(e, t, n, r), n !== null) {
      var l = Ie();
      ct(n, e, r, l), Ms(n, t, r);
    }
  }
  function kf(e, t, n) {
    var r = Bt(e), l = { lane: r, action: n, hasEagerState: !1, eagerState: null, next: null };
    if (Is(e)) Os(t, l);
    else {
      var i = e.alternate;
      if (e.lanes === 0 && (i === null || i.lanes === 0) && (i = t.lastRenderedReducer, i !== null)) try {
        var o = t.lastRenderedState, u = i(o, n);
        if (l.hasEagerState = !0, l.eagerState = u, it(u, o)) {
          var s = t.interleaved;
          s === null ? (l.next = l, Mi(t)) : (l.next = s.next, s.next = l), t.interleaved = l;
          return;
        }
      } catch {
      } finally {
      }
      n = cs(e, t, l, r), n !== null && (l = Ie(), ct(n, e, r, l), Ms(n, t, r));
    }
  }
  function Is(e) {
    var t = e.alternate;
    return e === ae || t !== null && t === ae;
  }
  function Os(e, t) {
    ar = ul = !0;
    var n = e.pending;
    n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
  }
  function Ms(e, t, n) {
    if ((n & 4194240) !== 0) {
      var r = t.lanes;
      r &= e.pendingLanes, n |= r, t.lanes = n, ql(e, n);
    }
  }
  var cl = { readContext: Je, useCallback: Pe, useContext: Pe, useEffect: Pe, useImperativeHandle: Pe, useInsertionEffect: Pe, useLayoutEffect: Pe, useMemo: Pe, useReducer: Pe, useRef: Pe, useState: Pe, useDebugValue: Pe, useDeferredValue: Pe, useTransition: Pe, useMutableSource: Pe, useSyncExternalStore: Pe, useId: Pe, unstable_isNewReconciler: !1 }, wf = { readContext: Je, useCallback: function(e, t) {
    return yt().memoizedState = [e, t === void 0 ? null : t], e;
  }, useContext: Je, useEffect: Cs, useImperativeHandle: function(e, t, n) {
    return n = n != null ? n.concat([e]) : null, sl(
      4194308,
      4,
      Ps.bind(null, t, e),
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
    return t = n !== void 0 ? n(t) : t, r.memoizedState = r.baseState = t, e = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: e, lastRenderedState: t }, r.queue = e, e = e.dispatch = gf.bind(null, ae, e), [r.memoizedState, e];
  }, useRef: function(e) {
    var t = yt();
    return e = { current: e }, t.memoizedState = e;
  }, useState: Es, useDebugValue: Gi, useDeferredValue: function(e) {
    return yt().memoizedState = e;
  }, useTransition: function() {
    var e = Es(!1), t = e[0];
    return e = yf.bind(null, e[1]), yt().memoizedState = e, [t, e];
  }, useMutableSource: function() {
  }, useSyncExternalStore: function(e, t, n) {
    var r = ae, l = yt();
    if (ue) {
      if (n === void 0) throw Error(d(407));
      n = n();
    } else {
      if (n = t(), ge === null) throw Error(d(349));
      (nn & 30) !== 0 || ys(r, t, n);
    }
    l.memoizedState = n;
    var i = { value: n, getSnapshot: t };
    return l.queue = i, Cs(ks.bind(
      null,
      r,
      i,
      e
    ), [e]), r.flags |= 2048, dr(9, gs.bind(null, r, i, n, t), void 0, null), n;
  }, useId: function() {
    var e = yt(), t = ge.identifierPrefix;
    if (ue) {
      var n = xt, r = Et;
      n = (r & ~(1 << 32 - lt(r) - 1)).toString(32) + n, t = ":" + t + "R" + n, n = cr++, 0 < n && (t += "H" + n.toString(32)), t += ":";
    } else n = vf++, t = ":" + t + "r" + n.toString(32) + ":";
    return e.memoizedState = t;
  }, unstable_isNewReconciler: !1 }, Sf = {
    readContext: Je,
    useCallback: Ls,
    useContext: Je,
    useEffect: Yi,
    useImperativeHandle: zs,
    useInsertionEffect: _s,
    useLayoutEffect: Ns,
    useMemo: Ts,
    useReducer: Wi,
    useRef: xs,
    useState: function() {
      return Wi(fr);
    },
    useDebugValue: Gi,
    useDeferredValue: function(e) {
      var t = be();
      return Rs(t, he.memoizedState, e);
    },
    useTransition: function() {
      var e = Wi(fr)[0], t = be().memoizedState;
      return [e, t];
    },
    useMutableSource: hs,
    useSyncExternalStore: vs,
    useId: js,
    unstable_isNewReconciler: !1
  }, Ef = { readContext: Je, useCallback: Ls, useContext: Je, useEffect: Yi, useImperativeHandle: zs, useInsertionEffect: _s, useLayoutEffect: Ns, useMemo: Ts, useReducer: Qi, useRef: xs, useState: function() {
    return Qi(fr);
  }, useDebugValue: Gi, useDeferredValue: function(e) {
    var t = be();
    return he === null ? t.memoizedState = e : Rs(t, he.memoizedState, e);
  }, useTransition: function() {
    var e = Qi(fr)[0], t = be().memoizedState;
    return [e, t];
  }, useMutableSource: hs, useSyncExternalStore: vs, useId: js, unstable_isNewReconciler: !1 };
  function ut(e, t) {
    if (e && e.defaultProps) {
      t = N({}, t), e = e.defaultProps;
      for (var n in e) t[n] === void 0 && (t[n] = e[n]);
      return t;
    }
    return t;
  }
  function Xi(e, t, n, r) {
    t = e.memoizedState, n = n(r, t), n = n == null ? t : N({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
  }
  var fl = { isMounted: function(e) {
    return (e = e._reactInternals) ? Xt(e) === e : !1;
  }, enqueueSetState: function(e, t, n) {
    e = e._reactInternals;
    var r = Ie(), l = Bt(e), i = _t(r, l);
    i.payload = t, n != null && (i.callback = n), t = $t(e, i, l), t !== null && (ct(t, e, l, r), rl(t, e, l));
  }, enqueueReplaceState: function(e, t, n) {
    e = e._reactInternals;
    var r = Ie(), l = Bt(e), i = _t(r, l);
    i.tag = 1, i.payload = t, n != null && (i.callback = n), t = $t(e, i, l), t !== null && (ct(t, e, l, r), rl(t, e, l));
  }, enqueueForceUpdate: function(e, t) {
    e = e._reactInternals;
    var n = Ie(), r = Bt(e), l = _t(n, r);
    l.tag = 2, t != null && (l.callback = t), t = $t(e, l, r), t !== null && (ct(t, e, r, n), rl(t, e, r));
  } };
  function Ds(e, t, n, r, l, i, o) {
    return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, i, o) : t.prototype && t.prototype.isPureReactComponent ? !Jn(n, r) || !Jn(l, i) : !0;
  }
  function Fs(e, t, n) {
    var r = !1, l = Ft, i = t.contextType;
    return typeof i == "object" && i !== null ? i = Je(i) : (l = Fe(t) ? Zt : Ne.current, r = t.contextTypes, i = (r = r != null) ? Sn(e, l) : Ft), t = new t(n, i), e.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null, t.updater = fl, e.stateNode = t, t._reactInternals = e, r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = l, e.__reactInternalMemoizedMaskedChildContext = i), t;
  }
  function As(e, t, n, r) {
    e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && fl.enqueueReplaceState(t, t.state, null);
  }
  function qi(e, t, n, r) {
    var l = e.stateNode;
    l.props = n, l.state = e.memoizedState, l.refs = {}, Di(e);
    var i = t.contextType;
    typeof i == "object" && i !== null ? l.context = Je(i) : (i = Fe(t) ? Zt : Ne.current, l.context = Sn(e, i)), l.state = e.memoizedState, i = t.getDerivedStateFromProps, typeof i == "function" && (Xi(e, t, i, n), l.state = e.memoizedState), typeof t.getDerivedStateFromProps == "function" || typeof l.getSnapshotBeforeUpdate == "function" || typeof l.UNSAFE_componentWillMount != "function" && typeof l.componentWillMount != "function" || (t = l.state, typeof l.componentWillMount == "function" && l.componentWillMount(), typeof l.UNSAFE_componentWillMount == "function" && l.UNSAFE_componentWillMount(), t !== l.state && fl.enqueueReplaceState(l, l.state, null), ll(e, n, l, r), l.state = e.memoizedState), typeof l.componentDidMount == "function" && (e.flags |= 4194308);
  }
  function Ln(e, t) {
    try {
      var n = "", r = t;
      do
        n += X(r), r = r.return;
      while (r);
      var l = n;
    } catch (i) {
      l = `
Error generating stack: ` + i.message + `
` + i.stack;
    }
    return { value: e, source: t, stack: l, digest: null };
  }
  function Zi(e, t, n) {
    return { value: e, source: null, stack: n ?? null, digest: t ?? null };
  }
  function Ji(e, t) {
    try {
      console.error(t.value);
    } catch (n) {
      setTimeout(function() {
        throw n;
      });
    }
  }
  var xf = typeof WeakMap == "function" ? WeakMap : Map;
  function Us(e, t, n) {
    n = _t(-1, n), n.tag = 3, n.payload = { element: null };
    var r = t.value;
    return n.callback = function() {
      gl || (gl = !0, mo = r), Ji(e, t);
    }, n;
  }
  function $s(e, t, n) {
    n = _t(-1, n), n.tag = 3;
    var r = e.type.getDerivedStateFromError;
    if (typeof r == "function") {
      var l = t.value;
      n.payload = function() {
        return r(l);
      }, n.callback = function() {
        Ji(e, t);
      };
    }
    var i = e.stateNode;
    return i !== null && typeof i.componentDidCatch == "function" && (n.callback = function() {
      Ji(e, t), typeof r != "function" && (Kt === null ? Kt = /* @__PURE__ */ new Set([this]) : Kt.add(this));
      var o = t.stack;
      this.componentDidCatch(t.value, { componentStack: o !== null ? o : "" });
    }), n;
  }
  function Hs(e, t, n) {
    var r = e.pingCache;
    if (r === null) {
      r = e.pingCache = new xf();
      var l = /* @__PURE__ */ new Set();
      r.set(t, l);
    } else l = r.get(t), l === void 0 && (l = /* @__PURE__ */ new Set(), r.set(t, l));
    l.has(n) || (l.add(n), e = Ff.bind(null, e, t, n), t.then(e, e));
  }
  function Ks(e) {
    do {
      var t;
      if ((t = e.tag === 13) && (t = e.memoizedState, t = t !== null ? t.dehydrated !== null : !0), t) return e;
      e = e.return;
    } while (e !== null);
    return null;
  }
  function Vs(e, t, n, r, l) {
    return (e.mode & 1) === 0 ? (e === t ? e.flags |= 65536 : (e.flags |= 128, n.flags |= 131072, n.flags &= -52805, n.tag === 1 && (n.alternate === null ? n.tag = 17 : (t = _t(-1, 1), t.tag = 2, $t(n, t, 1))), n.lanes |= 1), e) : (e.flags |= 65536, e.lanes = l, e);
  }
  var Cf = _e.ReactCurrentOwner, Ae = !1;
  function je(e, t, n, r) {
    t.child = e === null ? as(t, null, n, r) : _n(t, e.child, n, r);
  }
  function Bs(e, t, n, r, l) {
    n = n.render;
    var i = t.ref;
    return Pn(t, l), r = Vi(e, t, n, r, i, l), n = Bi(), e !== null && !Ae ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~l, Nt(e, t, l)) : (ue && n && Ni(t), t.flags |= 1, je(e, t, r, l), t.child);
  }
  function Ws(e, t, n, r, l) {
    if (e === null) {
      var i = n.type;
      return typeof i == "function" && !So(i) && i.defaultProps === void 0 && n.compare === null && n.defaultProps === void 0 ? (t.tag = 15, t.type = i, Qs(e, t, i, r, l)) : (e = Cl(n.type, null, r, t, t.mode, l), e.ref = t.ref, e.return = t, t.child = e);
    }
    if (i = e.child, (e.lanes & l) === 0) {
      var o = i.memoizedProps;
      if (n = n.compare, n = n !== null ? n : Jn, n(o, r) && e.ref === t.ref) return Nt(e, t, l);
    }
    return t.flags |= 1, e = Qt(i, r), e.ref = t.ref, e.return = t, t.child = e;
  }
  function Qs(e, t, n, r, l) {
    if (e !== null) {
      var i = e.memoizedProps;
      if (Jn(i, r) && e.ref === t.ref) if (Ae = !1, t.pendingProps = r = i, (e.lanes & l) !== 0) (e.flags & 131072) !== 0 && (Ae = !0);
      else return t.lanes = e.lanes, Nt(e, t, l);
    }
    return bi(e, t, n, r, l);
  }
  function Ys(e, t, n) {
    var r = t.pendingProps, l = r.children, i = e !== null ? e.memoizedState : null;
    if (r.mode === "hidden") if ((t.mode & 1) === 0) t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, re(Rn, Ge), Ge |= n;
    else {
      if ((n & 1073741824) === 0) return e = i !== null ? i.baseLanes | n : n, t.lanes = t.childLanes = 1073741824, t.memoizedState = { baseLanes: e, cachePool: null, transitions: null }, t.updateQueue = null, re(Rn, Ge), Ge |= e, null;
      t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, r = i !== null ? i.baseLanes : n, re(Rn, Ge), Ge |= r;
    }
    else i !== null ? (r = i.baseLanes | n, t.memoizedState = null) : r = n, re(Rn, Ge), Ge |= r;
    return je(e, t, l, n), t.child;
  }
  function Gs(e, t) {
    var n = t.ref;
    (e === null && n !== null || e !== null && e.ref !== n) && (t.flags |= 512, t.flags |= 2097152);
  }
  function bi(e, t, n, r, l) {
    var i = Fe(n) ? Zt : Ne.current;
    return i = Sn(t, i), Pn(t, l), n = Vi(e, t, n, r, i, l), r = Bi(), e !== null && !Ae ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~l, Nt(e, t, l)) : (ue && r && Ni(t), t.flags |= 1, je(e, t, n, l), t.child);
  }
  function Xs(e, t, n, r, l) {
    if (Fe(n)) {
      var i = !0;
      Xr(t);
    } else i = !1;
    if (Pn(t, l), t.stateNode === null) pl(e, t), Fs(t, n, r), qi(t, n, r, l), r = !0;
    else if (e === null) {
      var o = t.stateNode, u = t.memoizedProps;
      o.props = u;
      var s = o.context, h = n.contextType;
      typeof h == "object" && h !== null ? h = Je(h) : (h = Fe(n) ? Zt : Ne.current, h = Sn(t, h));
      var g = n.getDerivedStateFromProps, k = typeof g == "function" || typeof o.getSnapshotBeforeUpdate == "function";
      k || typeof o.UNSAFE_componentWillReceiveProps != "function" && typeof o.componentWillReceiveProps != "function" || (u !== r || s !== h) && As(t, o, r, h), Ut = !1;
      var v = t.memoizedState;
      o.state = v, ll(t, r, o, l), s = t.memoizedState, u !== r || v !== s || De.current || Ut ? (typeof g == "function" && (Xi(t, n, g, r), s = t.memoizedState), (u = Ut || Ds(t, n, u, r, v, s, h)) ? (k || typeof o.UNSAFE_componentWillMount != "function" && typeof o.componentWillMount != "function" || (typeof o.componentWillMount == "function" && o.componentWillMount(), typeof o.UNSAFE_componentWillMount == "function" && o.UNSAFE_componentWillMount()), typeof o.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof o.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = s), o.props = r, o.state = s, o.context = h, r = u) : (typeof o.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
    } else {
      o = t.stateNode, fs(e, t), u = t.memoizedProps, h = t.type === t.elementType ? u : ut(t.type, u), o.props = h, k = t.pendingProps, v = o.context, s = n.contextType, typeof s == "object" && s !== null ? s = Je(s) : (s = Fe(n) ? Zt : Ne.current, s = Sn(t, s));
      var C = n.getDerivedStateFromProps;
      (g = typeof C == "function" || typeof o.getSnapshotBeforeUpdate == "function") || typeof o.UNSAFE_componentWillReceiveProps != "function" && typeof o.componentWillReceiveProps != "function" || (u !== k || v !== s) && As(t, o, r, s), Ut = !1, v = t.memoizedState, o.state = v, ll(t, r, o, l);
      var L = t.memoizedState;
      u !== k || v !== L || De.current || Ut ? (typeof C == "function" && (Xi(t, n, C, r), L = t.memoizedState), (h = Ut || Ds(t, n, h, r, v, L, s) || !1) ? (g || typeof o.UNSAFE_componentWillUpdate != "function" && typeof o.componentWillUpdate != "function" || (typeof o.componentWillUpdate == "function" && o.componentWillUpdate(r, L, s), typeof o.UNSAFE_componentWillUpdate == "function" && o.UNSAFE_componentWillUpdate(r, L, s)), typeof o.componentDidUpdate == "function" && (t.flags |= 4), typeof o.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof o.componentDidUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = L), o.props = r, o.state = L, o.context = s, r = h) : (typeof o.componentDidUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != "function" || u === e.memoizedProps && v === e.memoizedState || (t.flags |= 1024), r = !1);
    }
    return eo(e, t, n, r, i, l);
  }
  function eo(e, t, n, r, l, i) {
    Gs(e, t);
    var o = (t.flags & 128) !== 0;
    if (!r && !o) return l && es(t, n, !1), Nt(e, t, i);
    r = t.stateNode, Cf.current = t;
    var u = o && typeof n.getDerivedStateFromError != "function" ? null : r.render();
    return t.flags |= 1, e !== null && o ? (t.child = _n(t, e.child, null, i), t.child = _n(t, null, u, i)) : je(e, t, u, i), t.memoizedState = r.state, l && es(t, n, !0), t.child;
  }
  function qs(e) {
    var t = e.stateNode;
    t.pendingContext ? Ju(e, t.pendingContext, t.pendingContext !== t.context) : t.context && Ju(e, t.context, !1), Fi(e, t.containerInfo);
  }
  function Zs(e, t, n, r, l) {
    return Cn(), Ti(l), t.flags |= 256, je(e, t, n, r), t.child;
  }
  var to = { dehydrated: null, treeContext: null, retryLane: 0 };
  function no(e) {
    return { baseLanes: e, cachePool: null, transitions: null };
  }
  function Js(e, t, n) {
    var r = t.pendingProps, l = se.current, i = !1, o = (t.flags & 128) !== 0, u;
    if ((u = o) || (u = e !== null && e.memoizedState === null ? !1 : (l & 2) !== 0), u ? (i = !0, t.flags &= -129) : (e === null || e.memoizedState !== null) && (l |= 1), re(se, l & 1), e === null)
      return Li(t), e = t.memoizedState, e !== null && (e = e.dehydrated, e !== null) ? ((t.mode & 1) === 0 ? t.lanes = 1 : e.data === "$!" ? t.lanes = 8 : t.lanes = 1073741824, null) : (o = r.children, e = r.fallback, i ? (r = t.mode, i = t.child, o = { mode: "hidden", children: o }, (r & 1) === 0 && i !== null ? (i.childLanes = 0, i.pendingProps = o) : i = _l(o, r, 0, null), e = sn(e, r, n, null), i.return = t, e.return = t, i.sibling = e, t.child = i, t.child.memoizedState = no(n), t.memoizedState = to, e) : ro(t, o));
    if (l = e.memoizedState, l !== null && (u = l.dehydrated, u !== null)) return _f(e, t, o, r, u, l, n);
    if (i) {
      i = r.fallback, o = t.mode, l = e.child, u = l.sibling;
      var s = { mode: "hidden", children: r.children };
      return (o & 1) === 0 && t.child !== l ? (r = t.child, r.childLanes = 0, r.pendingProps = s, t.deletions = null) : (r = Qt(l, s), r.subtreeFlags = l.subtreeFlags & 14680064), u !== null ? i = Qt(u, i) : (i = sn(i, o, n, null), i.flags |= 2), i.return = t, r.return = t, r.sibling = i, t.child = r, r = i, i = t.child, o = e.child.memoizedState, o = o === null ? no(n) : { baseLanes: o.baseLanes | n, cachePool: null, transitions: o.transitions }, i.memoizedState = o, i.childLanes = e.childLanes & ~n, t.memoizedState = to, r;
    }
    return i = e.child, e = i.sibling, r = Qt(i, { mode: "visible", children: r.children }), (t.mode & 1) === 0 && (r.lanes = n), r.return = t, r.sibling = null, e !== null && (n = t.deletions, n === null ? (t.deletions = [e], t.flags |= 16) : n.push(e)), t.child = r, t.memoizedState = null, r;
  }
  function ro(e, t) {
    return t = _l({ mode: "visible", children: t }, e.mode, 0, null), t.return = e, e.child = t;
  }
  function dl(e, t, n, r) {
    return r !== null && Ti(r), _n(t, e.child, null, n), e = ro(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
  }
  function _f(e, t, n, r, l, i, o) {
    if (n)
      return t.flags & 256 ? (t.flags &= -257, r = Zi(Error(d(422))), dl(e, t, o, r)) : t.memoizedState !== null ? (t.child = e.child, t.flags |= 128, null) : (i = r.fallback, l = t.mode, r = _l({ mode: "visible", children: r.children }, l, 0, null), i = sn(i, l, o, null), i.flags |= 2, r.return = t, i.return = t, r.sibling = i, t.child = r, (t.mode & 1) !== 0 && _n(t, e.child, null, o), t.child.memoizedState = no(o), t.memoizedState = to, i);
    if ((t.mode & 1) === 0) return dl(e, t, o, null);
    if (l.data === "$!") {
      if (r = l.nextSibling && l.nextSibling.dataset, r) var u = r.dgst;
      return r = u, i = Error(d(419)), r = Zi(i, r, void 0), dl(e, t, o, r);
    }
    if (u = (o & e.childLanes) !== 0, Ae || u) {
      if (r = ge, r !== null) {
        switch (o & -o) {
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
        l = (l & (r.suspendedLanes | o)) !== 0 ? 0 : l, l !== 0 && l !== i.retryLane && (i.retryLane = l, Ct(e, l), ct(r, e, l, -1));
      }
      return wo(), r = Zi(Error(d(421))), dl(e, t, o, r);
    }
    return l.data === "$?" ? (t.flags |= 128, t.child = e.child, t = Af.bind(null, e), l._reactRetry = t, null) : (e = i.treeContext, Ye = Mt(l.nextSibling), Qe = t, ue = !0, ot = null, e !== null && (qe[Ze++] = Et, qe[Ze++] = xt, qe[Ze++] = Jt, Et = e.id, xt = e.overflow, Jt = t), t = ro(t, r.children), t.flags |= 4096, t);
  }
  function bs(e, t, n) {
    e.lanes |= t;
    var r = e.alternate;
    r !== null && (r.lanes |= t), Oi(e.return, t, n);
  }
  function lo(e, t, n, r, l) {
    var i = e.memoizedState;
    i === null ? e.memoizedState = { isBackwards: t, rendering: null, renderingStartTime: 0, last: r, tail: n, tailMode: l } : (i.isBackwards = t, i.rendering = null, i.renderingStartTime = 0, i.last = r, i.tail = n, i.tailMode = l);
  }
  function ea(e, t, n) {
    var r = t.pendingProps, l = r.revealOrder, i = r.tail;
    if (je(e, t, r.children, n), r = se.current, (r & 2) !== 0) r = r & 1 | 2, t.flags |= 128;
    else {
      if (e !== null && (e.flags & 128) !== 0) e: for (e = t.child; e !== null; ) {
        if (e.tag === 13) e.memoizedState !== null && bs(e, n, t);
        else if (e.tag === 19) bs(e, n, t);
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
        for (n = t.child, l = null; n !== null; ) e = n.alternate, e !== null && il(e) === null && (l = n), n = n.sibling;
        n = l, n === null ? (l = t.child, t.child = null) : (l = n.sibling, n.sibling = null), lo(t, !1, l, n, i);
        break;
      case "backwards":
        for (n = null, l = t.child, t.child = null; l !== null; ) {
          if (e = l.alternate, e !== null && il(e) === null) {
            t.child = l;
            break;
          }
          e = l.sibling, l.sibling = n, n = l, l = e;
        }
        lo(t, !0, n, null, i);
        break;
      case "together":
        lo(t, !1, null, null, void 0);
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
    if (e !== null && t.child !== e.child) throw Error(d(153));
    if (t.child !== null) {
      for (e = t.child, n = Qt(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null; ) e = e.sibling, n = n.sibling = Qt(e, e.pendingProps), n.return = t;
      n.sibling = null;
    }
    return t.child;
  }
  function Nf(e, t, n) {
    switch (t.tag) {
      case 3:
        qs(t), Cn();
        break;
      case 5:
        ms(t);
        break;
      case 1:
        Fe(t.type) && Xr(t);
        break;
      case 4:
        Fi(t, t.stateNode.containerInfo);
        break;
      case 10:
        var r = t.type._context, l = t.memoizedProps.value;
        re(tl, r._currentValue), r._currentValue = l;
        break;
      case 13:
        if (r = t.memoizedState, r !== null)
          return r.dehydrated !== null ? (re(se, se.current & 1), t.flags |= 128, null) : (n & t.child.childLanes) !== 0 ? Js(e, t, n) : (re(se, se.current & 1), e = Nt(e, t, n), e !== null ? e.sibling : null);
        re(se, se.current & 1);
        break;
      case 19:
        if (r = (n & t.childLanes) !== 0, (e.flags & 128) !== 0) {
          if (r) return ea(e, t, n);
          t.flags |= 128;
        }
        if (l = t.memoizedState, l !== null && (l.rendering = null, l.tail = null, l.lastEffect = null), re(se, se.current), r) break;
        return null;
      case 22:
      case 23:
        return t.lanes = 0, Ys(e, t, n);
    }
    return Nt(e, t, n);
  }
  var ta, io, na, ra;
  ta = function(e, t) {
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
  }, io = function() {
  }, na = function(e, t, n, r) {
    var l = e.memoizedProps;
    if (l !== r) {
      e = t.stateNode, tn(vt.current);
      var i = null;
      switch (n) {
        case "input":
          l = Ol(e, l), r = Ol(e, r), i = [];
          break;
        case "select":
          l = N({}, l, { value: void 0 }), r = N({}, r, { value: void 0 }), i = [];
          break;
        case "textarea":
          l = Fl(e, l), r = Fl(e, r), i = [];
          break;
        default:
          typeof l.onClick != "function" && typeof r.onClick == "function" && (e.onclick = Qr);
      }
      Ul(n, r);
      var o;
      n = null;
      for (h in l) if (!r.hasOwnProperty(h) && l.hasOwnProperty(h) && l[h] != null) if (h === "style") {
        var u = l[h];
        for (o in u) u.hasOwnProperty(o) && (n || (n = {}), n[o] = "");
      } else h !== "dangerouslySetInnerHTML" && h !== "children" && h !== "suppressContentEditableWarning" && h !== "suppressHydrationWarning" && h !== "autoFocus" && (U.hasOwnProperty(h) ? i || (i = []) : (i = i || []).push(h, null));
      for (h in r) {
        var s = r[h];
        if (u = l != null ? l[h] : void 0, r.hasOwnProperty(h) && s !== u && (s != null || u != null)) if (h === "style") if (u) {
          for (o in u) !u.hasOwnProperty(o) || s && s.hasOwnProperty(o) || (n || (n = {}), n[o] = "");
          for (o in s) s.hasOwnProperty(o) && u[o] !== s[o] && (n || (n = {}), n[o] = s[o]);
        } else n || (i || (i = []), i.push(
          h,
          n
        )), n = s;
        else h === "dangerouslySetInnerHTML" ? (s = s ? s.__html : void 0, u = u ? u.__html : void 0, s != null && u !== s && (i = i || []).push(h, s)) : h === "children" ? typeof s != "string" && typeof s != "number" || (i = i || []).push(h, "" + s) : h !== "suppressContentEditableWarning" && h !== "suppressHydrationWarning" && (U.hasOwnProperty(h) ? (s != null && h === "onScroll" && le("scroll", e), i || u === s || (i = [])) : (i = i || []).push(h, s));
      }
      n && (i = i || []).push("style", n);
      var h = i;
      (t.updateQueue = h) && (t.flags |= 4);
    }
  }, ra = function(e, t, n, r) {
    n !== r && (t.flags |= 4);
  };
  function pr(e, t) {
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
  function Pf(e, t, n) {
    var r = t.pendingProps;
    switch (Pi(t), t.tag) {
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
        return Fe(t.type) && Gr(), ze(t), null;
      case 3:
        return r = t.stateNode, zn(), ie(De), ie(Ne), $i(), r.pendingContext && (r.context = r.pendingContext, r.pendingContext = null), (e === null || e.child === null) && (br(t) ? t.flags |= 4 : e === null || e.memoizedState.isDehydrated && (t.flags & 256) === 0 || (t.flags |= 1024, ot !== null && (yo(ot), ot = null))), io(e, t), ze(t), null;
      case 5:
        Ai(t);
        var l = tn(sr.current);
        if (n = t.type, e !== null && t.stateNode != null) na(e, t, n, r, l), e.ref !== t.ref && (t.flags |= 512, t.flags |= 2097152);
        else {
          if (!r) {
            if (t.stateNode === null) throw Error(d(166));
            return ze(t), null;
          }
          if (e = tn(vt.current), br(t)) {
            r = t.stateNode, n = t.type;
            var i = t.memoizedProps;
            switch (r[ht] = t, r[rr] = i, e = (t.mode & 1) !== 0, n) {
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
                for (l = 0; l < er.length; l++) le(er[l], r);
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
                Fo(r, i), le("invalid", r);
                break;
              case "select":
                r._wrapperState = { wasMultiple: !!i.multiple }, le("invalid", r);
                break;
              case "textarea":
                $o(r, i), le("invalid", r);
            }
            Ul(n, i), l = null;
            for (var o in i) if (i.hasOwnProperty(o)) {
              var u = i[o];
              o === "children" ? typeof u == "string" ? r.textContent !== u && (i.suppressHydrationWarning !== !0 && Wr(r.textContent, u, e), l = ["children", u]) : typeof u == "number" && r.textContent !== "" + u && (i.suppressHydrationWarning !== !0 && Wr(
                r.textContent,
                u,
                e
              ), l = ["children", "" + u]) : U.hasOwnProperty(o) && u != null && o === "onScroll" && le("scroll", r);
            }
            switch (n) {
              case "input":
                Er(r), Uo(r, i, !0);
                break;
              case "textarea":
                Er(r), Ko(r);
                break;
              case "select":
              case "option":
                break;
              default:
                typeof i.onClick == "function" && (r.onclick = Qr);
            }
            r = l, t.updateQueue = r, r !== null && (t.flags |= 4);
          } else {
            o = l.nodeType === 9 ? l : l.ownerDocument, e === "http://www.w3.org/1999/xhtml" && (e = Vo(n)), e === "http://www.w3.org/1999/xhtml" ? n === "script" ? (e = o.createElement("div"), e.innerHTML = "<script><\/script>", e = e.removeChild(e.firstChild)) : typeof r.is == "string" ? e = o.createElement(n, { is: r.is }) : (e = o.createElement(n), n === "select" && (o = e, r.multiple ? o.multiple = !0 : r.size && (o.size = r.size))) : e = o.createElementNS(e, n), e[ht] = t, e[rr] = r, ta(e, t, !1, !1), t.stateNode = e;
            e: {
              switch (o = $l(n, r), n) {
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
                  for (l = 0; l < er.length; l++) le(er[l], e);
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
                  Fo(e, r), l = Ol(e, r), le("invalid", e);
                  break;
                case "option":
                  l = r;
                  break;
                case "select":
                  e._wrapperState = { wasMultiple: !!r.multiple }, l = N({}, r, { value: void 0 }), le("invalid", e);
                  break;
                case "textarea":
                  $o(e, r), l = Fl(e, r), le("invalid", e);
                  break;
                default:
                  l = r;
              }
              Ul(n, l), u = l;
              for (i in u) if (u.hasOwnProperty(i)) {
                var s = u[i];
                i === "style" ? Qo(e, s) : i === "dangerouslySetInnerHTML" ? (s = s ? s.__html : void 0, s != null && Bo(e, s)) : i === "children" ? typeof s == "string" ? (n !== "textarea" || s !== "") && Mn(e, s) : typeof s == "number" && Mn(e, "" + s) : i !== "suppressContentEditableWarning" && i !== "suppressHydrationWarning" && i !== "autoFocus" && (U.hasOwnProperty(i) ? s != null && i === "onScroll" && le("scroll", e) : s != null && Ke(e, i, s, o));
              }
              switch (n) {
                case "input":
                  Er(e), Uo(e, r, !1);
                  break;
                case "textarea":
                  Er(e), Ko(e);
                  break;
                case "option":
                  r.value != null && e.setAttribute("value", "" + b(r.value));
                  break;
                case "select":
                  e.multiple = !!r.multiple, i = r.value, i != null ? an(e, !!r.multiple, i, !1) : r.defaultValue != null && an(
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
        if (e && t.stateNode != null) ra(e, t, e.memoizedProps, r);
        else {
          if (typeof r != "string" && t.stateNode === null) throw Error(d(166));
          if (n = tn(sr.current), tn(vt.current), br(t)) {
            if (r = t.stateNode, n = t.memoizedProps, r[ht] = t, (i = r.nodeValue !== n) && (e = Qe, e !== null)) switch (e.tag) {
              case 3:
                Wr(r.nodeValue, n, (e.mode & 1) !== 0);
                break;
              case 5:
                e.memoizedProps.suppressHydrationWarning !== !0 && Wr(r.nodeValue, n, (e.mode & 1) !== 0);
            }
            i && (t.flags |= 4);
          } else r = (n.nodeType === 9 ? n : n.ownerDocument).createTextNode(r), r[ht] = t, t.stateNode = r;
        }
        return ze(t), null;
      case 13:
        if (ie(se), r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
          if (ue && Ye !== null && (t.mode & 1) !== 0 && (t.flags & 128) === 0) os(), Cn(), t.flags |= 98560, i = !1;
          else if (i = br(t), r !== null && r.dehydrated !== null) {
            if (e === null) {
              if (!i) throw Error(d(318));
              if (i = t.memoizedState, i = i !== null ? i.dehydrated : null, !i) throw Error(d(317));
              i[ht] = t;
            } else Cn(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            ze(t), i = !1;
          } else ot !== null && (yo(ot), ot = null), i = !0;
          if (!i) return t.flags & 65536 ? t : null;
        }
        return (t.flags & 128) !== 0 ? (t.lanes = n, t) : (r = r !== null, r !== (e !== null && e.memoizedState !== null) && r && (t.child.flags |= 8192, (t.mode & 1) !== 0 && (e === null || (se.current & 1) !== 0 ? ve === 0 && (ve = 3) : wo())), t.updateQueue !== null && (t.flags |= 4), ze(t), null);
      case 4:
        return zn(), io(e, t), e === null && tr(t.stateNode.containerInfo), ze(t), null;
      case 10:
        return Ii(t.type._context), ze(t), null;
      case 17:
        return Fe(t.type) && Gr(), ze(t), null;
      case 19:
        if (ie(se), i = t.memoizedState, i === null) return ze(t), null;
        if (r = (t.flags & 128) !== 0, o = i.rendering, o === null) if (r) pr(i, !1);
        else {
          if (ve !== 0 || e !== null && (e.flags & 128) !== 0) for (e = t.child; e !== null; ) {
            if (o = il(e), o !== null) {
              for (t.flags |= 128, pr(i, !1), r = o.updateQueue, r !== null && (t.updateQueue = r, t.flags |= 4), t.subtreeFlags = 0, r = n, n = t.child; n !== null; ) i = n, e = r, i.flags &= 14680066, o = i.alternate, o === null ? (i.childLanes = 0, i.lanes = e, i.child = null, i.subtreeFlags = 0, i.memoizedProps = null, i.memoizedState = null, i.updateQueue = null, i.dependencies = null, i.stateNode = null) : (i.childLanes = o.childLanes, i.lanes = o.lanes, i.child = o.child, i.subtreeFlags = 0, i.deletions = null, i.memoizedProps = o.memoizedProps, i.memoizedState = o.memoizedState, i.updateQueue = o.updateQueue, i.type = o.type, e = o.dependencies, i.dependencies = e === null ? null : { lanes: e.lanes, firstContext: e.firstContext }), n = n.sibling;
              return re(se, se.current & 1 | 2), t.child;
            }
            e = e.sibling;
          }
          i.tail !== null && de() > jn && (t.flags |= 128, r = !0, pr(i, !1), t.lanes = 4194304);
        }
        else {
          if (!r) if (e = il(o), e !== null) {
            if (t.flags |= 128, r = !0, n = e.updateQueue, n !== null && (t.updateQueue = n, t.flags |= 4), pr(i, !0), i.tail === null && i.tailMode === "hidden" && !o.alternate && !ue) return ze(t), null;
          } else 2 * de() - i.renderingStartTime > jn && n !== 1073741824 && (t.flags |= 128, r = !0, pr(i, !1), t.lanes = 4194304);
          i.isBackwards ? (o.sibling = t.child, t.child = o) : (n = i.last, n !== null ? n.sibling = o : t.child = o, i.last = o);
        }
        return i.tail !== null ? (t = i.tail, i.rendering = t, i.tail = t.sibling, i.renderingStartTime = de(), t.sibling = null, n = se.current, re(se, r ? n & 1 | 2 : n & 1), t) : (ze(t), null);
      case 22:
      case 23:
        return ko(), r = t.memoizedState !== null, e !== null && e.memoizedState !== null !== r && (t.flags |= 8192), r && (t.mode & 1) !== 0 ? (Ge & 1073741824) !== 0 && (ze(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : ze(t), null;
      case 24:
        return null;
      case 25:
        return null;
    }
    throw Error(d(156, t.tag));
  }
  function zf(e, t) {
    switch (Pi(t), t.tag) {
      case 1:
        return Fe(t.type) && Gr(), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
      case 3:
        return zn(), ie(De), ie(Ne), $i(), e = t.flags, (e & 65536) !== 0 && (e & 128) === 0 ? (t.flags = e & -65537 | 128, t) : null;
      case 5:
        return Ai(t), null;
      case 13:
        if (ie(se), e = t.memoizedState, e !== null && e.dehydrated !== null) {
          if (t.alternate === null) throw Error(d(340));
          Cn();
        }
        return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
      case 19:
        return ie(se), null;
      case 4:
        return zn(), null;
      case 10:
        return Ii(t.type._context), null;
      case 22:
      case 23:
        return ko(), null;
      case 24:
        return null;
      default:
        return null;
    }
  }
  var ml = !1, Le = !1, Lf = typeof WeakSet == "function" ? WeakSet : Set, _ = null;
  function Tn(e, t) {
    var n = e.ref;
    if (n !== null) if (typeof n == "function") try {
      n(null);
    } catch (r) {
      fe(e, t, r);
    }
    else n.current = null;
  }
  function oo(e, t, n) {
    try {
      n();
    } catch (r) {
      fe(e, t, r);
    }
  }
  var la = !1;
  function Tf(e, t) {
    if (gi = Or, e = Du(), ci(e)) {
      if ("selectionStart" in e) var n = { start: e.selectionStart, end: e.selectionEnd };
      else e: {
        n = (n = e.ownerDocument) && n.defaultView || window;
        var r = n.getSelection && n.getSelection();
        if (r && r.rangeCount !== 0) {
          n = r.anchorNode;
          var l = r.anchorOffset, i = r.focusNode;
          r = r.focusOffset;
          try {
            n.nodeType, i.nodeType;
          } catch {
            n = null;
            break e;
          }
          var o = 0, u = -1, s = -1, h = 0, g = 0, k = e, v = null;
          t: for (; ; ) {
            for (var C; k !== n || l !== 0 && k.nodeType !== 3 || (u = o + l), k !== i || r !== 0 && k.nodeType !== 3 || (s = o + r), k.nodeType === 3 && (o += k.nodeValue.length), (C = k.firstChild) !== null; )
              v = k, k = C;
            for (; ; ) {
              if (k === e) break t;
              if (v === n && ++h === l && (u = o), v === i && ++g === r && (s = o), (C = k.nextSibling) !== null) break;
              k = v, v = k.parentNode;
            }
            k = C;
          }
          n = u === -1 || s === -1 ? null : { start: u, end: s };
        } else n = null;
      }
      n = n || { start: 0, end: 0 };
    } else n = null;
    for (ki = { focusedElem: e, selectionRange: n }, Or = !1, _ = t; _ !== null; ) if (t = _, e = t.child, (t.subtreeFlags & 1028) !== 0 && e !== null) e.return = t, _ = e;
    else for (; _ !== null; ) {
      t = _;
      try {
        var L = t.alternate;
        if ((t.flags & 1024) !== 0) switch (t.tag) {
          case 0:
          case 11:
          case 15:
            break;
          case 1:
            if (L !== null) {
              var T = L.memoizedProps, pe = L.memoizedState, p = t.stateNode, a = p.getSnapshotBeforeUpdate(t.elementType === t.type ? T : ut(t.type, T), pe);
              p.__reactInternalSnapshotBeforeUpdate = a;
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
            throw Error(d(163));
        }
      } catch (w) {
        fe(t, t.return, w);
      }
      if (e = t.sibling, e !== null) {
        e.return = t.return, _ = e;
        break;
      }
      _ = t.return;
    }
    return L = la, la = !1, L;
  }
  function mr(e, t, n) {
    var r = t.updateQueue;
    if (r = r !== null ? r.lastEffect : null, r !== null) {
      var l = r = r.next;
      do {
        if ((l.tag & e) === e) {
          var i = l.destroy;
          l.destroy = void 0, i !== void 0 && oo(t, n, i);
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
  function uo(e) {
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
  function ia(e) {
    var t = e.alternate;
    t !== null && (e.alternate = null, ia(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && (delete t[ht], delete t[rr], delete t[xi], delete t[df], delete t[pf])), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
  }
  function oa(e) {
    return e.tag === 5 || e.tag === 3 || e.tag === 4;
  }
  function ua(e) {
    e: for (; ; ) {
      for (; e.sibling === null; ) {
        if (e.return === null || oa(e.return)) return null;
        e = e.return;
      }
      for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18; ) {
        if (e.flags & 2 || e.child === null || e.tag === 4) continue e;
        e.child.return = e, e = e.child;
      }
      if (!(e.flags & 2)) return e.stateNode;
    }
  }
  function so(e, t, n) {
    var r = e.tag;
    if (r === 5 || r === 6) e = e.stateNode, t ? n.nodeType === 8 ? n.parentNode.insertBefore(e, t) : n.insertBefore(e, t) : (n.nodeType === 8 ? (t = n.parentNode, t.insertBefore(e, n)) : (t = n, t.appendChild(e)), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = Qr));
    else if (r !== 4 && (e = e.child, e !== null)) for (so(e, t, n), e = e.sibling; e !== null; ) so(e, t, n), e = e.sibling;
  }
  function ao(e, t, n) {
    var r = e.tag;
    if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
    else if (r !== 4 && (e = e.child, e !== null)) for (ao(e, t, n), e = e.sibling; e !== null; ) ao(e, t, n), e = e.sibling;
  }
  var Ee = null, st = !1;
  function Ht(e, t, n) {
    for (n = n.child; n !== null; ) sa(e, t, n), n = n.sibling;
  }
  function sa(e, t, n) {
    if (mt && typeof mt.onCommitFiberUnmount == "function") try {
      mt.onCommitFiberUnmount(zr, n);
    } catch {
    }
    switch (n.tag) {
      case 5:
        Le || Tn(n, t);
      case 6:
        var r = Ee, l = st;
        Ee = null, Ht(e, t, n), Ee = r, st = l, Ee !== null && (st ? (e = Ee, n = n.stateNode, e.nodeType === 8 ? e.parentNode.removeChild(n) : e.removeChild(n)) : Ee.removeChild(n.stateNode));
        break;
      case 18:
        Ee !== null && (st ? (e = Ee, n = n.stateNode, e.nodeType === 8 ? Ei(e.parentNode, n) : e.nodeType === 1 && Ei(e, n), Qn(e)) : Ei(Ee, n.stateNode));
        break;
      case 4:
        r = Ee, l = st, Ee = n.stateNode.containerInfo, st = !0, Ht(e, t, n), Ee = r, st = l;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        if (!Le && (r = n.updateQueue, r !== null && (r = r.lastEffect, r !== null))) {
          l = r = r.next;
          do {
            var i = l, o = i.destroy;
            i = i.tag, o !== void 0 && ((i & 2) !== 0 || (i & 4) !== 0) && oo(n, t, o), l = l.next;
          } while (l !== r);
        }
        Ht(e, t, n);
        break;
      case 1:
        if (!Le && (Tn(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function")) try {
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
        n.mode & 1 ? (Le = (r = Le) || n.memoizedState !== null, Ht(e, t, n), Le = r) : Ht(e, t, n);
        break;
      default:
        Ht(e, t, n);
    }
  }
  function aa(e) {
    var t = e.updateQueue;
    if (t !== null) {
      e.updateQueue = null;
      var n = e.stateNode;
      n === null && (n = e.stateNode = new Lf()), t.forEach(function(r) {
        var l = Uf.bind(null, e, r);
        n.has(r) || (n.add(r), r.then(l, l));
      });
    }
  }
  function at(e, t) {
    var n = t.deletions;
    if (n !== null) for (var r = 0; r < n.length; r++) {
      var l = n[r];
      try {
        var i = e, o = t, u = o;
        e: for (; u !== null; ) {
          switch (u.tag) {
            case 5:
              Ee = u.stateNode, st = !1;
              break e;
            case 3:
              Ee = u.stateNode.containerInfo, st = !0;
              break e;
            case 4:
              Ee = u.stateNode.containerInfo, st = !0;
              break e;
          }
          u = u.return;
        }
        if (Ee === null) throw Error(d(160));
        sa(i, o, l), Ee = null, st = !1;
        var s = l.alternate;
        s !== null && (s.return = null), l.return = null;
      } catch (h) {
        fe(l, t, h);
      }
    }
    if (t.subtreeFlags & 12854) for (t = t.child; t !== null; ) ca(t, e), t = t.sibling;
  }
  function ca(e, t) {
    var n = e.alternate, r = e.flags;
    switch (e.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        if (at(t, e), gt(e), r & 4) {
          try {
            mr(3, e, e.return), hl(3, e);
          } catch (T) {
            fe(e, e.return, T);
          }
          try {
            mr(5, e, e.return);
          } catch (T) {
            fe(e, e.return, T);
          }
        }
        break;
      case 1:
        at(t, e), gt(e), r & 512 && n !== null && Tn(n, n.return);
        break;
      case 5:
        if (at(t, e), gt(e), r & 512 && n !== null && Tn(n, n.return), e.flags & 32) {
          var l = e.stateNode;
          try {
            Mn(l, "");
          } catch (T) {
            fe(e, e.return, T);
          }
        }
        if (r & 4 && (l = e.stateNode, l != null)) {
          var i = e.memoizedProps, o = n !== null ? n.memoizedProps : i, u = e.type, s = e.updateQueue;
          if (e.updateQueue = null, s !== null) try {
            u === "input" && i.type === "radio" && i.name != null && Ao(l, i), $l(u, o);
            var h = $l(u, i);
            for (o = 0; o < s.length; o += 2) {
              var g = s[o], k = s[o + 1];
              g === "style" ? Qo(l, k) : g === "dangerouslySetInnerHTML" ? Bo(l, k) : g === "children" ? Mn(l, k) : Ke(l, g, k, h);
            }
            switch (u) {
              case "input":
                Ml(l, i);
                break;
              case "textarea":
                Ho(l, i);
                break;
              case "select":
                var v = l._wrapperState.wasMultiple;
                l._wrapperState.wasMultiple = !!i.multiple;
                var C = i.value;
                C != null ? an(l, !!i.multiple, C, !1) : v !== !!i.multiple && (i.defaultValue != null ? an(
                  l,
                  !!i.multiple,
                  i.defaultValue,
                  !0
                ) : an(l, !!i.multiple, i.multiple ? [] : "", !1));
            }
            l[rr] = i;
          } catch (T) {
            fe(e, e.return, T);
          }
        }
        break;
      case 6:
        if (at(t, e), gt(e), r & 4) {
          if (e.stateNode === null) throw Error(d(162));
          l = e.stateNode, i = e.memoizedProps;
          try {
            l.nodeValue = i;
          } catch (T) {
            fe(e, e.return, T);
          }
        }
        break;
      case 3:
        if (at(t, e), gt(e), r & 4 && n !== null && n.memoizedState.isDehydrated) try {
          Qn(t.containerInfo);
        } catch (T) {
          fe(e, e.return, T);
        }
        break;
      case 4:
        at(t, e), gt(e);
        break;
      case 13:
        at(t, e), gt(e), l = e.child, l.flags & 8192 && (i = l.memoizedState !== null, l.stateNode.isHidden = i, !i || l.alternate !== null && l.alternate.memoizedState !== null || (po = de())), r & 4 && aa(e);
        break;
      case 22:
        if (g = n !== null && n.memoizedState !== null, e.mode & 1 ? (Le = (h = Le) || g, at(t, e), Le = h) : at(t, e), gt(e), r & 8192) {
          if (h = e.memoizedState !== null, (e.stateNode.isHidden = h) && !g && (e.mode & 1) !== 0) for (_ = e, g = e.child; g !== null; ) {
            for (k = _ = g; _ !== null; ) {
              switch (v = _, C = v.child, v.tag) {
                case 0:
                case 11:
                case 14:
                case 15:
                  mr(4, v, v.return);
                  break;
                case 1:
                  Tn(v, v.return);
                  var L = v.stateNode;
                  if (typeof L.componentWillUnmount == "function") {
                    r = v, n = v.return;
                    try {
                      t = r, L.props = t.memoizedProps, L.state = t.memoizedState, L.componentWillUnmount();
                    } catch (T) {
                      fe(r, n, T);
                    }
                  }
                  break;
                case 5:
                  Tn(v, v.return);
                  break;
                case 22:
                  if (v.memoizedState !== null) {
                    pa(k);
                    continue;
                  }
              }
              C !== null ? (C.return = v, _ = C) : pa(k);
            }
            g = g.sibling;
          }
          e: for (g = null, k = e; ; ) {
            if (k.tag === 5) {
              if (g === null) {
                g = k;
                try {
                  l = k.stateNode, h ? (i = l.style, typeof i.setProperty == "function" ? i.setProperty("display", "none", "important") : i.display = "none") : (u = k.stateNode, s = k.memoizedProps.style, o = s != null && s.hasOwnProperty("display") ? s.display : null, u.style.display = Wo("display", o));
                } catch (T) {
                  fe(e, e.return, T);
                }
              }
            } else if (k.tag === 6) {
              if (g === null) try {
                k.stateNode.nodeValue = h ? "" : k.memoizedProps;
              } catch (T) {
                fe(e, e.return, T);
              }
            } else if ((k.tag !== 22 && k.tag !== 23 || k.memoizedState === null || k === e) && k.child !== null) {
              k.child.return = k, k = k.child;
              continue;
            }
            if (k === e) break e;
            for (; k.sibling === null; ) {
              if (k.return === null || k.return === e) break e;
              g === k && (g = null), k = k.return;
            }
            g === k && (g = null), k.sibling.return = k.return, k = k.sibling;
          }
        }
        break;
      case 19:
        at(t, e), gt(e), r & 4 && aa(e);
        break;
      case 21:
        break;
      default:
        at(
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
            if (oa(n)) {
              var r = n;
              break e;
            }
            n = n.return;
          }
          throw Error(d(160));
        }
        switch (r.tag) {
          case 5:
            var l = r.stateNode;
            r.flags & 32 && (Mn(l, ""), r.flags &= -33);
            var i = ua(e);
            ao(e, i, l);
            break;
          case 3:
          case 4:
            var o = r.stateNode.containerInfo, u = ua(e);
            so(e, u, o);
            break;
          default:
            throw Error(d(161));
        }
      } catch (s) {
        fe(e, e.return, s);
      }
      e.flags &= -3;
    }
    t & 4096 && (e.flags &= -4097);
  }
  function Rf(e, t, n) {
    _ = e, fa(e);
  }
  function fa(e, t, n) {
    for (var r = (e.mode & 1) !== 0; _ !== null; ) {
      var l = _, i = l.child;
      if (l.tag === 22 && r) {
        var o = l.memoizedState !== null || ml;
        if (!o) {
          var u = l.alternate, s = u !== null && u.memoizedState !== null || Le;
          u = ml;
          var h = Le;
          if (ml = o, (Le = s) && !h) for (_ = l; _ !== null; ) o = _, s = o.child, o.tag === 22 && o.memoizedState !== null ? ma(l) : s !== null ? (s.return = o, _ = s) : ma(l);
          for (; i !== null; ) _ = i, fa(i), i = i.sibling;
          _ = l, ml = u, Le = h;
        }
        da(e);
      } else (l.subtreeFlags & 8772) !== 0 && i !== null ? (i.return = l, _ = i) : da(e);
    }
  }
  function da(e) {
    for (; _ !== null; ) {
      var t = _;
      if ((t.flags & 8772) !== 0) {
        var n = t.alternate;
        try {
          if ((t.flags & 8772) !== 0) switch (t.tag) {
            case 0:
            case 11:
            case 15:
              Le || hl(5, t);
              break;
            case 1:
              var r = t.stateNode;
              if (t.flags & 4 && !Le) if (n === null) r.componentDidMount();
              else {
                var l = t.elementType === t.type ? n.memoizedProps : ut(t.type, n.memoizedProps);
                r.componentDidUpdate(l, n.memoizedState, r.__reactInternalSnapshotBeforeUpdate);
              }
              var i = t.updateQueue;
              i !== null && ps(t, i, r);
              break;
            case 3:
              var o = t.updateQueue;
              if (o !== null) {
                if (n = null, t.child !== null) switch (t.child.tag) {
                  case 5:
                    n = t.child.stateNode;
                    break;
                  case 1:
                    n = t.child.stateNode;
                }
                ps(t, o, n);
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
                  var g = h.memoizedState;
                  if (g !== null) {
                    var k = g.dehydrated;
                    k !== null && Qn(k);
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
              throw Error(d(163));
          }
          Le || t.flags & 512 && uo(t);
        } catch (v) {
          fe(t, t.return, v);
        }
      }
      if (t === e) {
        _ = null;
        break;
      }
      if (n = t.sibling, n !== null) {
        n.return = t.return, _ = n;
        break;
      }
      _ = t.return;
    }
  }
  function pa(e) {
    for (; _ !== null; ) {
      var t = _;
      if (t === e) {
        _ = null;
        break;
      }
      var n = t.sibling;
      if (n !== null) {
        n.return = t.return, _ = n;
        break;
      }
      _ = t.return;
    }
  }
  function ma(e) {
    for (; _ !== null; ) {
      var t = _;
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
            var i = t.return;
            try {
              uo(t);
            } catch (s) {
              fe(t, i, s);
            }
            break;
          case 5:
            var o = t.return;
            try {
              uo(t);
            } catch (s) {
              fe(t, o, s);
            }
        }
      } catch (s) {
        fe(t, t.return, s);
      }
      if (t === e) {
        _ = null;
        break;
      }
      var u = t.sibling;
      if (u !== null) {
        u.return = t.return, _ = u;
        break;
      }
      _ = t.return;
    }
  }
  var jf = Math.ceil, vl = _e.ReactCurrentDispatcher, co = _e.ReactCurrentOwner, et = _e.ReactCurrentBatchConfig, G = 0, ge = null, me = null, xe = 0, Ge = 0, Rn = Dt(0), ve = 0, hr = null, rn = 0, yl = 0, fo = 0, vr = null, Ue = null, po = 0, jn = 1 / 0, Pt = null, gl = !1, mo = null, Kt = null, kl = !1, Vt = null, wl = 0, yr = 0, ho = null, Sl = -1, El = 0;
  function Ie() {
    return (G & 6) !== 0 ? de() : Sl !== -1 ? Sl : Sl = de();
  }
  function Bt(e) {
    return (e.mode & 1) === 0 ? 1 : (G & 2) !== 0 && xe !== 0 ? xe & -xe : hf.transition !== null ? (El === 0 && (El = uu()), El) : (e = ee, e !== 0 || (e = window.event, e = e === void 0 ? 16 : vu(e.type)), e);
  }
  function ct(e, t, n, r) {
    if (50 < yr) throw yr = 0, ho = null, Error(d(185));
    Hn(e, n, r), ((G & 2) === 0 || e !== ge) && (e === ge && ((G & 2) === 0 && (yl |= n), ve === 4 && Wt(e, xe)), $e(e, r), n === 1 && G === 0 && (t.mode & 1) === 0 && (jn = de() + 500, qr && At()));
  }
  function $e(e, t) {
    var n = e.callbackNode;
    mc(e, t);
    var r = Rr(e, e === ge ? xe : 0);
    if (r === 0) n !== null && lu(n), e.callbackNode = null, e.callbackPriority = 0;
    else if (t = r & -r, e.callbackPriority !== t) {
      if (n != null && lu(n), t === 1) e.tag === 0 ? mf(va.bind(null, e)) : ts(va.bind(null, e)), cf(function() {
        (G & 6) === 0 && At();
      }), n = null;
      else {
        switch (su(r)) {
          case 1:
            n = Yl;
            break;
          case 4:
            n = iu;
            break;
          case 16:
            n = Pr;
            break;
          case 536870912:
            n = ou;
            break;
          default:
            n = Pr;
        }
        n = Ca(n, ha.bind(null, e));
      }
      e.callbackPriority = t, e.callbackNode = n;
    }
  }
  function ha(e, t) {
    if (Sl = -1, El = 0, (G & 6) !== 0) throw Error(d(327));
    var n = e.callbackNode;
    if (In() && e.callbackNode !== n) return null;
    var r = Rr(e, e === ge ? xe : 0);
    if (r === 0) return null;
    if ((r & 30) !== 0 || (r & e.expiredLanes) !== 0 || t) t = xl(e, r);
    else {
      t = r;
      var l = G;
      G |= 2;
      var i = ga();
      (ge !== e || xe !== t) && (Pt = null, jn = de() + 500, on(e, t));
      do
        try {
          Mf();
          break;
        } catch (u) {
          ya(e, u);
        }
      while (!0);
      ji(), vl.current = i, G = l, me !== null ? t = 0 : (ge = null, xe = 0, t = ve);
    }
    if (t !== 0) {
      if (t === 2 && (l = Gl(e), l !== 0 && (r = l, t = vo(e, l))), t === 1) throw n = hr, on(e, 0), Wt(e, r), $e(e, de()), n;
      if (t === 6) Wt(e, r);
      else {
        if (l = e.current.alternate, (r & 30) === 0 && !If(l) && (t = xl(e, r), t === 2 && (i = Gl(e), i !== 0 && (r = i, t = vo(e, i))), t === 1)) throw n = hr, on(e, 0), Wt(e, r), $e(e, de()), n;
        switch (e.finishedWork = l, e.finishedLanes = r, t) {
          case 0:
          case 1:
            throw Error(d(345));
          case 2:
            un(e, Ue, Pt);
            break;
          case 3:
            if (Wt(e, r), (r & 130023424) === r && (t = po + 500 - de(), 10 < t)) {
              if (Rr(e, 0) !== 0) break;
              if (l = e.suspendedLanes, (l & r) !== r) {
                Ie(), e.pingedLanes |= e.suspendedLanes & l;
                break;
              }
              e.timeoutHandle = Si(un.bind(null, e, Ue, Pt), t);
              break;
            }
            un(e, Ue, Pt);
            break;
          case 4:
            if (Wt(e, r), (r & 4194240) === r) break;
            for (t = e.eventTimes, l = -1; 0 < r; ) {
              var o = 31 - lt(r);
              i = 1 << o, o = t[o], o > l && (l = o), r &= ~i;
            }
            if (r = l, r = de() - r, r = (120 > r ? 120 : 480 > r ? 480 : 1080 > r ? 1080 : 1920 > r ? 1920 : 3e3 > r ? 3e3 : 4320 > r ? 4320 : 1960 * jf(r / 1960)) - r, 10 < r) {
              e.timeoutHandle = Si(un.bind(null, e, Ue, Pt), r);
              break;
            }
            un(e, Ue, Pt);
            break;
          case 5:
            un(e, Ue, Pt);
            break;
          default:
            throw Error(d(329));
        }
      }
    }
    return $e(e, de()), e.callbackNode === n ? ha.bind(null, e) : null;
  }
  function vo(e, t) {
    var n = vr;
    return e.current.memoizedState.isDehydrated && (on(e, t).flags |= 256), e = xl(e, t), e !== 2 && (t = Ue, Ue = n, t !== null && yo(t)), e;
  }
  function yo(e) {
    Ue === null ? Ue = e : Ue.push.apply(Ue, e);
  }
  function If(e) {
    for (var t = e; ; ) {
      if (t.flags & 16384) {
        var n = t.updateQueue;
        if (n !== null && (n = n.stores, n !== null)) for (var r = 0; r < n.length; r++) {
          var l = n[r], i = l.getSnapshot;
          l = l.value;
          try {
            if (!it(i(), l)) return !1;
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
    for (t &= ~fo, t &= ~yl, e.suspendedLanes |= t, e.pingedLanes &= ~t, e = e.expirationTimes; 0 < t; ) {
      var n = 31 - lt(t), r = 1 << n;
      e[n] = -1, t &= ~r;
    }
  }
  function va(e) {
    if ((G & 6) !== 0) throw Error(d(327));
    In();
    var t = Rr(e, 0);
    if ((t & 1) === 0) return $e(e, de()), null;
    var n = xl(e, t);
    if (e.tag !== 0 && n === 2) {
      var r = Gl(e);
      r !== 0 && (t = r, n = vo(e, r));
    }
    if (n === 1) throw n = hr, on(e, 0), Wt(e, t), $e(e, de()), n;
    if (n === 6) throw Error(d(345));
    return e.finishedWork = e.current.alternate, e.finishedLanes = t, un(e, Ue, Pt), $e(e, de()), null;
  }
  function go(e, t) {
    var n = G;
    G |= 1;
    try {
      return e(t);
    } finally {
      G = n, G === 0 && (jn = de() + 500, qr && At());
    }
  }
  function ln(e) {
    Vt !== null && Vt.tag === 0 && (G & 6) === 0 && In();
    var t = G;
    G |= 1;
    var n = et.transition, r = ee;
    try {
      if (et.transition = null, ee = 1, e) return e();
    } finally {
      ee = r, et.transition = n, G = t, (G & 6) === 0 && At();
    }
  }
  function ko() {
    Ge = Rn.current, ie(Rn);
  }
  function on(e, t) {
    e.finishedWork = null, e.finishedLanes = 0;
    var n = e.timeoutHandle;
    if (n !== -1 && (e.timeoutHandle = -1, af(n)), me !== null) for (n = me.return; n !== null; ) {
      var r = n;
      switch (Pi(r), r.tag) {
        case 1:
          r = r.type.childContextTypes, r != null && Gr();
          break;
        case 3:
          zn(), ie(De), ie(Ne), $i();
          break;
        case 5:
          Ai(r);
          break;
        case 4:
          zn();
          break;
        case 13:
          ie(se);
          break;
        case 19:
          ie(se);
          break;
        case 10:
          Ii(r.type._context);
          break;
        case 22:
        case 23:
          ko();
      }
      n = n.return;
    }
    if (ge = e, me = e = Qt(e.current, null), xe = Ge = t, ve = 0, hr = null, fo = yl = rn = 0, Ue = vr = null, en !== null) {
      for (t = 0; t < en.length; t++) if (n = en[t], r = n.interleaved, r !== null) {
        n.interleaved = null;
        var l = r.next, i = n.pending;
        if (i !== null) {
          var o = i.next;
          i.next = l, r.next = o;
        }
        n.pending = r;
      }
      en = null;
    }
    return e;
  }
  function ya(e, t) {
    do {
      var n = me;
      try {
        if (ji(), ol.current = cl, ul) {
          for (var r = ae.memoizedState; r !== null; ) {
            var l = r.queue;
            l !== null && (l.pending = null), r = r.next;
          }
          ul = !1;
        }
        if (nn = 0, ye = he = ae = null, ar = !1, cr = 0, co.current = null, n === null || n.return === null) {
          ve = 1, hr = t, me = null;
          break;
        }
        e: {
          var i = e, o = n.return, u = n, s = t;
          if (t = xe, u.flags |= 32768, s !== null && typeof s == "object" && typeof s.then == "function") {
            var h = s, g = u, k = g.tag;
            if ((g.mode & 1) === 0 && (k === 0 || k === 11 || k === 15)) {
              var v = g.alternate;
              v ? (g.updateQueue = v.updateQueue, g.memoizedState = v.memoizedState, g.lanes = v.lanes) : (g.updateQueue = null, g.memoizedState = null);
            }
            var C = Ks(o);
            if (C !== null) {
              C.flags &= -257, Vs(C, o, u, i, t), C.mode & 1 && Hs(i, h, t), t = C, s = h;
              var L = t.updateQueue;
              if (L === null) {
                var T = /* @__PURE__ */ new Set();
                T.add(s), t.updateQueue = T;
              } else L.add(s);
              break e;
            } else {
              if ((t & 1) === 0) {
                Hs(i, h, t), wo();
                break e;
              }
              s = Error(d(426));
            }
          } else if (ue && u.mode & 1) {
            var pe = Ks(o);
            if (pe !== null) {
              (pe.flags & 65536) === 0 && (pe.flags |= 256), Vs(pe, o, u, i, t), Ti(Ln(s, u));
              break e;
            }
          }
          i = s = Ln(s, u), ve !== 4 && (ve = 2), vr === null ? vr = [i] : vr.push(i), i = o;
          do {
            switch (i.tag) {
              case 3:
                i.flags |= 65536, t &= -t, i.lanes |= t;
                var p = Us(i, s, t);
                ds(i, p);
                break e;
              case 1:
                u = s;
                var a = i.type, m = i.stateNode;
                if ((i.flags & 128) === 0 && (typeof a.getDerivedStateFromError == "function" || m !== null && typeof m.componentDidCatch == "function" && (Kt === null || !Kt.has(m)))) {
                  i.flags |= 65536, t &= -t, i.lanes |= t;
                  var w = $s(i, u, t);
                  ds(i, w);
                  break e;
                }
            }
            i = i.return;
          } while (i !== null);
        }
        wa(n);
      } catch (R) {
        t = R, me === n && n !== null && (me = n = n.return);
        continue;
      }
      break;
    } while (!0);
  }
  function ga() {
    var e = vl.current;
    return vl.current = cl, e === null ? cl : e;
  }
  function wo() {
    (ve === 0 || ve === 3 || ve === 2) && (ve = 4), ge === null || (rn & 268435455) === 0 && (yl & 268435455) === 0 || Wt(ge, xe);
  }
  function xl(e, t) {
    var n = G;
    G |= 2;
    var r = ga();
    (ge !== e || xe !== t) && (Pt = null, on(e, t));
    do
      try {
        Of();
        break;
      } catch (l) {
        ya(e, l);
      }
    while (!0);
    if (ji(), G = n, vl.current = r, me !== null) throw Error(d(261));
    return ge = null, xe = 0, ve;
  }
  function Of() {
    for (; me !== null; ) ka(me);
  }
  function Mf() {
    for (; me !== null && !ic(); ) ka(me);
  }
  function ka(e) {
    var t = xa(e.alternate, e, Ge);
    e.memoizedProps = e.pendingProps, t === null ? wa(e) : me = t, co.current = null;
  }
  function wa(e) {
    var t = e;
    do {
      var n = t.alternate;
      if (e = t.return, (t.flags & 32768) === 0) {
        if (n = Pf(n, t, Ge), n !== null) {
          me = n;
          return;
        }
      } else {
        if (n = zf(n, t), n !== null) {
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
    var r = ee, l = et.transition;
    try {
      et.transition = null, ee = 1, Df(e, t, n, r);
    } finally {
      et.transition = l, ee = r;
    }
    return null;
  }
  function Df(e, t, n, r) {
    do
      In();
    while (Vt !== null);
    if ((G & 6) !== 0) throw Error(d(327));
    n = e.finishedWork;
    var l = e.finishedLanes;
    if (n === null) return null;
    if (e.finishedWork = null, e.finishedLanes = 0, n === e.current) throw Error(d(177));
    e.callbackNode = null, e.callbackPriority = 0;
    var i = n.lanes | n.childLanes;
    if (hc(e, i), e === ge && (me = ge = null, xe = 0), (n.subtreeFlags & 2064) === 0 && (n.flags & 2064) === 0 || kl || (kl = !0, Ca(Pr, function() {
      return In(), null;
    })), i = (n.flags & 15990) !== 0, (n.subtreeFlags & 15990) !== 0 || i) {
      i = et.transition, et.transition = null;
      var o = ee;
      ee = 1;
      var u = G;
      G |= 4, co.current = null, Tf(e, n), ca(n, e), tf(ki), Or = !!gi, ki = gi = null, e.current = n, Rf(n), oc(), G = u, ee = o, et.transition = i;
    } else e.current = n;
    if (kl && (kl = !1, Vt = e, wl = l), i = e.pendingLanes, i === 0 && (Kt = null), ac(n.stateNode), $e(e, de()), t !== null) for (r = e.onRecoverableError, n = 0; n < t.length; n++) l = t[n], r(l.value, { componentStack: l.stack, digest: l.digest });
    if (gl) throw gl = !1, e = mo, mo = null, e;
    return (wl & 1) !== 0 && e.tag !== 0 && In(), i = e.pendingLanes, (i & 1) !== 0 ? e === ho ? yr++ : (yr = 0, ho = e) : yr = 0, At(), null;
  }
  function In() {
    if (Vt !== null) {
      var e = su(wl), t = et.transition, n = ee;
      try {
        if (et.transition = null, ee = 16 > e ? 16 : e, Vt === null) var r = !1;
        else {
          if (e = Vt, Vt = null, wl = 0, (G & 6) !== 0) throw Error(d(331));
          var l = G;
          for (G |= 4, _ = e.current; _ !== null; ) {
            var i = _, o = i.child;
            if ((_.flags & 16) !== 0) {
              var u = i.deletions;
              if (u !== null) {
                for (var s = 0; s < u.length; s++) {
                  var h = u[s];
                  for (_ = h; _ !== null; ) {
                    var g = _;
                    switch (g.tag) {
                      case 0:
                      case 11:
                      case 15:
                        mr(8, g, i);
                    }
                    var k = g.child;
                    if (k !== null) k.return = g, _ = k;
                    else for (; _ !== null; ) {
                      g = _;
                      var v = g.sibling, C = g.return;
                      if (ia(g), g === h) {
                        _ = null;
                        break;
                      }
                      if (v !== null) {
                        v.return = C, _ = v;
                        break;
                      }
                      _ = C;
                    }
                  }
                }
                var L = i.alternate;
                if (L !== null) {
                  var T = L.child;
                  if (T !== null) {
                    L.child = null;
                    do {
                      var pe = T.sibling;
                      T.sibling = null, T = pe;
                    } while (T !== null);
                  }
                }
                _ = i;
              }
            }
            if ((i.subtreeFlags & 2064) !== 0 && o !== null) o.return = i, _ = o;
            else e: for (; _ !== null; ) {
              if (i = _, (i.flags & 2048) !== 0) switch (i.tag) {
                case 0:
                case 11:
                case 15:
                  mr(9, i, i.return);
              }
              var p = i.sibling;
              if (p !== null) {
                p.return = i.return, _ = p;
                break e;
              }
              _ = i.return;
            }
          }
          var a = e.current;
          for (_ = a; _ !== null; ) {
            o = _;
            var m = o.child;
            if ((o.subtreeFlags & 2064) !== 0 && m !== null) m.return = o, _ = m;
            else e: for (o = a; _ !== null; ) {
              if (u = _, (u.flags & 2048) !== 0) try {
                switch (u.tag) {
                  case 0:
                  case 11:
                  case 15:
                    hl(9, u);
                }
              } catch (R) {
                fe(u, u.return, R);
              }
              if (u === o) {
                _ = null;
                break e;
              }
              var w = u.sibling;
              if (w !== null) {
                w.return = u.return, _ = w;
                break e;
              }
              _ = u.return;
            }
          }
          if (G = l, At(), mt && typeof mt.onPostCommitFiberRoot == "function") try {
            mt.onPostCommitFiberRoot(zr, e);
          } catch {
          }
          r = !0;
        }
        return r;
      } finally {
        ee = n, et.transition = t;
      }
    }
    return !1;
  }
  function Sa(e, t, n) {
    t = Ln(n, t), t = Us(e, t, 1), e = $t(e, t, 1), t = Ie(), e !== null && (Hn(e, 1, t), $e(e, t));
  }
  function fe(e, t, n) {
    if (e.tag === 3) Sa(e, e, n);
    else for (; t !== null; ) {
      if (t.tag === 3) {
        Sa(t, e, n);
        break;
      } else if (t.tag === 1) {
        var r = t.stateNode;
        if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (Kt === null || !Kt.has(r))) {
          e = Ln(n, e), e = $s(t, e, 1), t = $t(t, e, 1), e = Ie(), t !== null && (Hn(t, 1, e), $e(t, e));
          break;
        }
      }
      t = t.return;
    }
  }
  function Ff(e, t, n) {
    var r = e.pingCache;
    r !== null && r.delete(t), t = Ie(), e.pingedLanes |= e.suspendedLanes & n, ge === e && (xe & n) === n && (ve === 4 || ve === 3 && (xe & 130023424) === xe && 500 > de() - po ? on(e, 0) : fo |= n), $e(e, t);
  }
  function Ea(e, t) {
    t === 0 && ((e.mode & 1) === 0 ? t = 1 : (t = Tr, Tr <<= 1, (Tr & 130023424) === 0 && (Tr = 4194304)));
    var n = Ie();
    e = Ct(e, t), e !== null && (Hn(e, t, n), $e(e, n));
  }
  function Af(e) {
    var t = e.memoizedState, n = 0;
    t !== null && (n = t.retryLane), Ea(e, n);
  }
  function Uf(e, t) {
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
        throw Error(d(314));
    }
    r !== null && r.delete(t), Ea(e, n);
  }
  var xa;
  xa = function(e, t, n) {
    if (e !== null) if (e.memoizedProps !== t.pendingProps || De.current) Ae = !0;
    else {
      if ((e.lanes & n) === 0 && (t.flags & 128) === 0) return Ae = !1, Nf(e, t, n);
      Ae = (e.flags & 131072) !== 0;
    }
    else Ae = !1, ue && (t.flags & 1048576) !== 0 && ns(t, Jr, t.index);
    switch (t.lanes = 0, t.tag) {
      case 2:
        var r = t.type;
        pl(e, t), e = t.pendingProps;
        var l = Sn(t, Ne.current);
        Pn(t, n), l = Vi(null, t, r, e, l, n);
        var i = Bi();
        return t.flags |= 1, typeof l == "object" && l !== null && typeof l.render == "function" && l.$$typeof === void 0 ? (t.tag = 1, t.memoizedState = null, t.updateQueue = null, Fe(r) ? (i = !0, Xr(t)) : i = !1, t.memoizedState = l.state !== null && l.state !== void 0 ? l.state : null, Di(t), l.updater = fl, t.stateNode = l, l._reactInternals = t, qi(t, r, e, n), t = eo(null, t, r, !0, i, n)) : (t.tag = 0, ue && i && Ni(t), je(null, t, l, n), t = t.child), t;
      case 16:
        r = t.elementType;
        e: {
          switch (pl(e, t), e = t.pendingProps, l = r._init, r = l(r._payload), t.type = r, l = t.tag = Hf(r), e = ut(r, e), l) {
            case 0:
              t = bi(null, t, r, e, n);
              break e;
            case 1:
              t = Xs(null, t, r, e, n);
              break e;
            case 11:
              t = Bs(null, t, r, e, n);
              break e;
            case 14:
              t = Ws(null, t, r, ut(r.type, e), n);
              break e;
          }
          throw Error(d(
            306,
            r,
            ""
          ));
        }
        return t;
      case 0:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : ut(r, l), bi(e, t, r, l, n);
      case 1:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : ut(r, l), Xs(e, t, r, l, n);
      case 3:
        e: {
          if (qs(t), e === null) throw Error(d(387));
          r = t.pendingProps, i = t.memoizedState, l = i.element, fs(e, t), ll(t, r, null, n);
          var o = t.memoizedState;
          if (r = o.element, i.isDehydrated) if (i = { element: r, isDehydrated: !1, cache: o.cache, pendingSuspenseBoundaries: o.pendingSuspenseBoundaries, transitions: o.transitions }, t.updateQueue.baseState = i, t.memoizedState = i, t.flags & 256) {
            l = Ln(Error(d(423)), t), t = Zs(e, t, r, n, l);
            break e;
          } else if (r !== l) {
            l = Ln(Error(d(424)), t), t = Zs(e, t, r, n, l);
            break e;
          } else for (Ye = Mt(t.stateNode.containerInfo.firstChild), Qe = t, ue = !0, ot = null, n = as(t, null, r, n), t.child = n; n; ) n.flags = n.flags & -3 | 4096, n = n.sibling;
          else {
            if (Cn(), r === l) {
              t = Nt(e, t, n);
              break e;
            }
            je(e, t, r, n);
          }
          t = t.child;
        }
        return t;
      case 5:
        return ms(t), e === null && Li(t), r = t.type, l = t.pendingProps, i = e !== null ? e.memoizedProps : null, o = l.children, wi(r, l) ? o = null : i !== null && wi(r, i) && (t.flags |= 32), Gs(e, t), je(e, t, o, n), t.child;
      case 6:
        return e === null && Li(t), null;
      case 13:
        return Js(e, t, n);
      case 4:
        return Fi(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = _n(t, null, r, n) : je(e, t, r, n), t.child;
      case 11:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : ut(r, l), Bs(e, t, r, l, n);
      case 7:
        return je(e, t, t.pendingProps, n), t.child;
      case 8:
        return je(e, t, t.pendingProps.children, n), t.child;
      case 12:
        return je(e, t, t.pendingProps.children, n), t.child;
      case 10:
        e: {
          if (r = t.type._context, l = t.pendingProps, i = t.memoizedProps, o = l.value, re(tl, r._currentValue), r._currentValue = o, i !== null) if (it(i.value, o)) {
            if (i.children === l.children && !De.current) {
              t = Nt(e, t, n);
              break e;
            }
          } else for (i = t.child, i !== null && (i.return = t); i !== null; ) {
            var u = i.dependencies;
            if (u !== null) {
              o = i.child;
              for (var s = u.firstContext; s !== null; ) {
                if (s.context === r) {
                  if (i.tag === 1) {
                    s = _t(-1, n & -n), s.tag = 2;
                    var h = i.updateQueue;
                    if (h !== null) {
                      h = h.shared;
                      var g = h.pending;
                      g === null ? s.next = s : (s.next = g.next, g.next = s), h.pending = s;
                    }
                  }
                  i.lanes |= n, s = i.alternate, s !== null && (s.lanes |= n), Oi(
                    i.return,
                    n,
                    t
                  ), u.lanes |= n;
                  break;
                }
                s = s.next;
              }
            } else if (i.tag === 10) o = i.type === t.type ? null : i.child;
            else if (i.tag === 18) {
              if (o = i.return, o === null) throw Error(d(341));
              o.lanes |= n, u = o.alternate, u !== null && (u.lanes |= n), Oi(o, n, t), o = i.sibling;
            } else o = i.child;
            if (o !== null) o.return = i;
            else for (o = i; o !== null; ) {
              if (o === t) {
                o = null;
                break;
              }
              if (i = o.sibling, i !== null) {
                i.return = o.return, o = i;
                break;
              }
              o = o.return;
            }
            i = o;
          }
          je(e, t, l.children, n), t = t.child;
        }
        return t;
      case 9:
        return l = t.type, r = t.pendingProps.children, Pn(t, n), l = Je(l), r = r(l), t.flags |= 1, je(e, t, r, n), t.child;
      case 14:
        return r = t.type, l = ut(r, t.pendingProps), l = ut(r.type, l), Ws(e, t, r, l, n);
      case 15:
        return Qs(e, t, t.type, t.pendingProps, n);
      case 17:
        return r = t.type, l = t.pendingProps, l = t.elementType === r ? l : ut(r, l), pl(e, t), t.tag = 1, Fe(r) ? (e = !0, Xr(t)) : e = !1, Pn(t, n), Fs(t, r, l), qi(t, r, l, n), eo(null, t, r, !0, e, n);
      case 19:
        return ea(e, t, n);
      case 22:
        return Ys(e, t, n);
    }
    throw Error(d(156, t.tag));
  };
  function Ca(e, t) {
    return ru(e, t);
  }
  function $f(e, t, n, r) {
    this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function tt(e, t, n, r) {
    return new $f(e, t, n, r);
  }
  function So(e) {
    return e = e.prototype, !(!e || !e.isReactComponent);
  }
  function Hf(e) {
    if (typeof e == "function") return So(e) ? 1 : 0;
    if (e != null) {
      if (e = e.$$typeof, e === dt) return 11;
      if (e === pt) return 14;
    }
    return 2;
  }
  function Qt(e, t) {
    var n = e.alternate;
    return n === null ? (n = tt(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 14680064, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n;
  }
  function Cl(e, t, n, r, l, i) {
    var o = 2;
    if (r = e, typeof e == "function") So(e) && (o = 1);
    else if (typeof e == "string") o = 5;
    else e: switch (e) {
      case Oe:
        return sn(n.children, l, i, t);
      case Xe:
        o = 8, l |= 8;
        break;
      case zt:
        return e = tt(12, n, t, l | 2), e.elementType = zt, e.lanes = i, e;
      case Ve:
        return e = tt(13, n, t, l), e.elementType = Ve, e.lanes = i, e;
      case rt:
        return e = tt(19, n, t, l), e.elementType = rt, e.lanes = i, e;
      case ce:
        return _l(n, l, i, t);
      default:
        if (typeof e == "object" && e !== null) switch (e.$$typeof) {
          case kt:
            o = 10;
            break e;
          case Gt:
            o = 9;
            break e;
          case dt:
            o = 11;
            break e;
          case pt:
            o = 14;
            break e;
          case Me:
            o = 16, r = null;
            break e;
        }
        throw Error(d(130, e == null ? e : typeof e, ""));
    }
    return t = tt(o, n, t, l), t.elementType = e, t.type = r, t.lanes = i, t;
  }
  function sn(e, t, n, r) {
    return e = tt(7, e, r, t), e.lanes = n, e;
  }
  function _l(e, t, n, r) {
    return e = tt(22, e, r, t), e.elementType = ce, e.lanes = n, e.stateNode = { isHidden: !1 }, e;
  }
  function Eo(e, t, n) {
    return e = tt(6, e, null, t), e.lanes = n, e;
  }
  function xo(e, t, n) {
    return t = tt(4, e.children !== null ? e.children : [], e.key, t), t.lanes = n, t.stateNode = { containerInfo: e.containerInfo, pendingChildren: null, implementation: e.implementation }, t;
  }
  function Kf(e, t, n, r, l) {
    this.tag = t, this.containerInfo = e, this.finishedWork = this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.pendingContext = this.context = null, this.callbackPriority = 0, this.eventTimes = Xl(0), this.expirationTimes = Xl(-1), this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = Xl(0), this.identifierPrefix = r, this.onRecoverableError = l, this.mutableSourceEagerHydrationData = null;
  }
  function Co(e, t, n, r, l, i, o, u, s) {
    return e = new Kf(e, t, n, u, s), t === 1 ? (t = 1, i === !0 && (t |= 8)) : t = 0, i = tt(3, null, null, t), e.current = i, i.stateNode = e, i.memoizedState = { element: r, isDehydrated: n, cache: null, transitions: null, pendingSuspenseBoundaries: null }, Di(i), e;
  }
  function Vf(e, t, n) {
    var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return { $$typeof: Re, key: r == null ? null : "" + r, children: e, containerInfo: t, implementation: n };
  }
  function _a(e) {
    if (!e) return Ft;
    e = e._reactInternals;
    e: {
      if (Xt(e) !== e || e.tag !== 1) throw Error(d(170));
      var t = e;
      do {
        switch (t.tag) {
          case 3:
            t = t.stateNode.context;
            break e;
          case 1:
            if (Fe(t.type)) {
              t = t.stateNode.__reactInternalMemoizedMergedChildContext;
              break e;
            }
        }
        t = t.return;
      } while (t !== null);
      throw Error(d(171));
    }
    if (e.tag === 1) {
      var n = e.type;
      if (Fe(n)) return bu(e, n, t);
    }
    return t;
  }
  function Na(e, t, n, r, l, i, o, u, s) {
    return e = Co(n, r, !0, e, l, i, o, u, s), e.context = _a(null), n = e.current, r = Ie(), l = Bt(n), i = _t(r, l), i.callback = t ?? null, $t(n, i, l), e.current.lanes = l, Hn(e, l, r), $e(e, r), e;
  }
  function Nl(e, t, n, r) {
    var l = t.current, i = Ie(), o = Bt(l);
    return n = _a(n), t.context === null ? t.context = n : t.pendingContext = n, t = _t(i, o), t.payload = { element: e }, r = r === void 0 ? null : r, r !== null && (t.callback = r), e = $t(l, t, o), e !== null && (ct(e, l, o, i), rl(e, l, o)), o;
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
  function Pa(e, t) {
    if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
      var n = e.retryLane;
      e.retryLane = n !== 0 && n < t ? n : t;
    }
  }
  function _o(e, t) {
    Pa(e, t), (e = e.alternate) && Pa(e, t);
  }
  function Bf() {
    return null;
  }
  var za = typeof reportError == "function" ? reportError : function(e) {
    console.error(e);
  };
  function No(e) {
    this._internalRoot = e;
  }
  zl.prototype.render = No.prototype.render = function(e) {
    var t = this._internalRoot;
    if (t === null) throw Error(d(409));
    Nl(e, t, null, null);
  }, zl.prototype.unmount = No.prototype.unmount = function() {
    var e = this._internalRoot;
    if (e !== null) {
      this._internalRoot = null;
      var t = e.containerInfo;
      ln(function() {
        Nl(null, e, null, null);
      }), t[wt] = null;
    }
  };
  function zl(e) {
    this._internalRoot = e;
  }
  zl.prototype.unstable_scheduleHydration = function(e) {
    if (e) {
      var t = fu();
      e = { blockedOn: null, target: e, priority: t };
      for (var n = 0; n < jt.length && t !== 0 && t < jt[n].priority; n++) ;
      jt.splice(n, 0, e), n === 0 && mu(e);
    }
  };
  function Po(e) {
    return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
  }
  function Ll(e) {
    return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11 && (e.nodeType !== 8 || e.nodeValue !== " react-mount-point-unstable "));
  }
  function La() {
  }
  function Wf(e, t, n, r, l) {
    if (l) {
      if (typeof r == "function") {
        var i = r;
        r = function() {
          var h = Pl(o);
          i.call(h);
        };
      }
      var o = Na(t, r, e, 0, null, !1, !1, "", La);
      return e._reactRootContainer = o, e[wt] = o.current, tr(e.nodeType === 8 ? e.parentNode : e), ln(), o;
    }
    for (; l = e.lastChild; ) e.removeChild(l);
    if (typeof r == "function") {
      var u = r;
      r = function() {
        var h = Pl(s);
        u.call(h);
      };
    }
    var s = Co(e, 0, !1, null, null, !1, !1, "", La);
    return e._reactRootContainer = s, e[wt] = s.current, tr(e.nodeType === 8 ? e.parentNode : e), ln(function() {
      Nl(t, s, n, r);
    }), s;
  }
  function Tl(e, t, n, r, l) {
    var i = n._reactRootContainer;
    if (i) {
      var o = i;
      if (typeof l == "function") {
        var u = l;
        l = function() {
          var s = Pl(o);
          u.call(s);
        };
      }
      Nl(t, o, e, l);
    } else o = Wf(n, t, e, l, r);
    return Pl(o);
  }
  au = function(e) {
    switch (e.tag) {
      case 3:
        var t = e.stateNode;
        if (t.current.memoizedState.isDehydrated) {
          var n = $n(t.pendingLanes);
          n !== 0 && (ql(t, n | 1), $e(t, de()), (G & 6) === 0 && (jn = de() + 500, At()));
        }
        break;
      case 13:
        ln(function() {
          var r = Ct(e, 1);
          if (r !== null) {
            var l = Ie();
            ct(r, e, 1, l);
          }
        }), _o(e, 1);
    }
  }, Zl = function(e) {
    if (e.tag === 13) {
      var t = Ct(e, 134217728);
      if (t !== null) {
        var n = Ie();
        ct(t, e, 134217728, n);
      }
      _o(e, 134217728);
    }
  }, cu = function(e) {
    if (e.tag === 13) {
      var t = Bt(e), n = Ct(e, t);
      if (n !== null) {
        var r = Ie();
        ct(n, e, t, r);
      }
      _o(e, t);
    }
  }, fu = function() {
    return ee;
  }, du = function(e, t) {
    var n = ee;
    try {
      return ee = e, t();
    } finally {
      ee = n;
    }
  }, Vl = function(e, t, n) {
    switch (t) {
      case "input":
        if (Ml(e, n), t = n.name, n.type === "radio" && t != null) {
          for (n = e; n.parentNode; ) n = n.parentNode;
          for (n = n.querySelectorAll("input[name=" + JSON.stringify("" + t) + '][type="radio"]'), t = 0; t < n.length; t++) {
            var r = n[t];
            if (r !== e && r.form === e.form) {
              var l = Yr(r);
              if (!l) throw Error(d(90));
              Do(r), Ml(r, l);
            }
          }
        }
        break;
      case "textarea":
        Ho(e, n);
        break;
      case "select":
        t = n.value, t != null && an(e, !!n.multiple, t, !1);
    }
  }, qo = go, Zo = ln;
  var Qf = { usingClientEntryPoint: !1, Events: [lr, kn, Yr, Go, Xo, go] }, gr = { findFiberByHostInstance: qt, bundleType: 0, version: "18.3.1", rendererPackageName: "react-dom" }, Yf = { bundleType: gr.bundleType, version: gr.version, rendererPackageName: gr.rendererPackageName, rendererConfig: gr.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setErrorHandler: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: _e.ReactCurrentDispatcher, findHostInstanceByFiber: function(e) {
    return e = tu(e), e === null ? null : e.stateNode;
  }, findFiberByHostInstance: gr.findFiberByHostInstance || Bf, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null, reconcilerVersion: "18.3.1-next-f1338f8080-20240426" };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var Rl = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!Rl.isDisabled && Rl.supportsFiber) try {
      zr = Rl.inject(Yf), mt = Rl;
    } catch {
    }
  }
  return He.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = Qf, He.createPortal = function(e, t) {
    var n = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!Po(t)) throw Error(d(200));
    return Vf(e, t, null, n);
  }, He.createRoot = function(e, t) {
    if (!Po(e)) throw Error(d(299));
    var n = !1, r = "", l = za;
    return t != null && (t.unstable_strictMode === !0 && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onRecoverableError !== void 0 && (l = t.onRecoverableError)), t = Co(e, 1, !1, null, null, n, !1, r, l), e[wt] = t.current, tr(e.nodeType === 8 ? e.parentNode : e), new No(t);
  }, He.findDOMNode = function(e) {
    if (e == null) return null;
    if (e.nodeType === 1) return e;
    var t = e._reactInternals;
    if (t === void 0)
      throw typeof e.render == "function" ? Error(d(188)) : (e = Object.keys(e).join(","), Error(d(268, e)));
    return e = tu(t), e = e === null ? null : e.stateNode, e;
  }, He.flushSync = function(e) {
    return ln(e);
  }, He.hydrate = function(e, t, n) {
    if (!Ll(t)) throw Error(d(200));
    return Tl(null, e, t, !0, n);
  }, He.hydrateRoot = function(e, t, n) {
    if (!Po(e)) throw Error(d(405));
    var r = n != null && n.hydratedSources || null, l = !1, i = "", o = za;
    if (n != null && (n.unstable_strictMode === !0 && (l = !0), n.identifierPrefix !== void 0 && (i = n.identifierPrefix), n.onRecoverableError !== void 0 && (o = n.onRecoverableError)), t = Na(t, null, e, 1, n ?? null, l, !1, i, o), e[wt] = t.current, tr(e), r) for (e = 0; e < r.length; e++) n = r[e], l = n._getVersion, l = l(n._source), t.mutableSourceEagerHydrationData == null ? t.mutableSourceEagerHydrationData = [n, l] : t.mutableSourceEagerHydrationData.push(
      n,
      l
    );
    return new zl(t);
  }, He.render = function(e, t, n) {
    if (!Ll(t)) throw Error(d(200));
    return Tl(null, e, t, !1, n);
  }, He.unmountComponentAtNode = function(e) {
    if (!Ll(e)) throw Error(d(40));
    return e._reactRootContainer ? (ln(function() {
      Tl(null, null, e, !1, function() {
        e._reactRootContainer = null, e[wt] = null;
      });
    }), !0) : !1;
  }, He.unstable_batchedUpdates = go, He.unstable_renderSubtreeIntoContainer = function(e, t, n, r) {
    if (!Ll(n)) throw Error(d(200));
    if (e == null || e._reactInternals === void 0) throw Error(d(38));
    return Tl(e, t, n, !1, r);
  }, He.version = "18.3.1-next-f1338f8080-20240426", He;
}
var Aa;
function sd() {
  if (Aa) return To.exports;
  Aa = 1;
  function c() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(c);
      } catch (x) {
        console.error(x);
      }
  }
  return c(), To.exports = ud(), To.exports;
}
var Ua;
function ad() {
  if (Ua) return jl;
  Ua = 1;
  var c = sd();
  return jl.createRoot = c.createRoot, jl.hydrateRoot = c.hydrateRoot, jl;
}
var cd = ad();
function $a(c) {
  return /^[\x21-\x7e]{20,}$/.test(c.trim());
}
function wr({ apiKeys: c }) {
  return [...new Set(c.map((x) => x.trim()).filter((x) => x.length > 0))];
}
function Mo(c) {
  return c.providers.flatMap((x) => {
    const { provider: d } = x;
    if (ft[d].noKey)
      return [{ provider: d, key: null, isUsable: !0 }];
    const P = wr(x);
    return P.length === 0 ? [{ provider: d, key: null, isUsable: !1 }] : P.map((U) => ({ provider: d, key: U, isUsable: !0 }));
  });
}
function Il(c, x, d) {
  return { ...c, providers: c.providers.map((P) => P.provider === x ? { ...P, ...d } : P) };
}
function Ha(c, x, d) {
  const { defaultModel: P, noKey: U } = ft[x], D = c.providers.find((M) => M.provider === x), z = U ? [] : [.../* @__PURE__ */ new Set([...D ? wr(D) : [], d.trim()])], O = D ? Il(c, x, { apiKeys: z }) : { ...c, providers: [...c.providers, { provider: x, model: P, apiKeys: z }] };
  return U ? { ...O, ollamaUrl: d.trim() } : O;
}
function fd(c, { provider: x, key: d }) {
  const P = c.providers.find((D) => D.provider === x), U = P ? wr(P).filter((D) => D !== d) : [];
  return d !== null && U.length > 0 ? Il(c, x, { apiKeys: U }) : { ...c, providers: c.providers.filter((D) => D.provider !== x) };
}
function dd(c, { provider: x, key: d }) {
  const P = c.providers.findIndex((H) => H.provider === x), U = c.providers[P];
  if (!U)
    return c;
  const D = wr(U), z = d === null ? 0 : D.indexOf(d);
  if (z > 0) {
    const H = D.filter((A) => A !== d);
    return Il(c, x, {
      apiKeys: [...H.slice(0, z - 1), ...D.slice(z, z + 1), ...H.slice(z - 1)]
    });
  }
  const O = c.providers.slice(0, P), M = O.map((H) => ft[H.provider].noKey === !0 || wr(H).length > 0).lastIndexOf(!0);
  return M < 0 ? c : {
    ...c,
    providers: [...O.slice(0, M), U, ...O.slice(M), ...c.providers.slice(P + 1)]
  };
}
function Ka({ label: c, isOpenAtFirst: x = !1, children: d }) {
  const [P, U] = Te.useState(x);
  return S.jsxs("div", { className: "md-disclosure", children: [S.jsxs("button", { type: "button", className: "md-disclosure-btn", "aria-expanded": P, onClick: () => U(!P), children: [S.jsx("span", { children: c }), S.jsx("span", { className: "md-chevron", "aria-hidden": "true" })] }), P && S.jsx("div", { className: "md-disclosure-body", children: d })] });
}
const pd = ["he"], md = {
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
      added: (c) => `${c} was added.`,
      incompleteKey: "This doesn't look like a whole key. Copy all of it from the provider's site.",
      missingAddress: "Type the address Ollama runs at.",
      knownKey: "This key is already in the list.",
      severalHint: "You can add several keys, also from the same provider.",
      savedHeading: "Your keys",
      firstBadge: "first",
      backupBadge: "backup",
      missingKeyBadge: "key missing",
      moveUpLabel: (c) => `Move ${c} up`,
      removeLabel: (c) => `Remove ${c}`,
      fallbackHint: "If a key is busy or fails, the next one takes over by itself.",
      models: "Choose a model",
      favoriteWithoutKey: "No key? Use a free AI chat",
      favoriteSummary: (c) => `Favorite free chat: ${c}`,
      favoriteGroupAriaLabel: "Favorite free AI app",
      favoriteNone: "None",
      favoriteHint: "Just a saved preference. Picking one here never opens anything.",
      glossaryLinkText: "New to AI agents? What's a prompt, model, or API key?"
    },
    askExternally: {
      askButton: (c) => `Ask ${c}`,
      openedPrefix: (c) => `Opened ${c}`,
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
      added: (c) => `${c} : ajouté.`,
      incompleteKey: "Cela ne ressemble pas à une clé entière. Copiez-la en entier depuis le site du fournisseur.",
      missingAddress: "Indiquez l'adresse d'Ollama.",
      knownKey: "Cette clé est déjà dans la liste.",
      severalHint: "Vous pouvez ajouter plusieurs clés, même du même fournisseur.",
      savedHeading: "Vos clés",
      firstBadge: "première",
      backupBadge: "secours",
      missingKeyBadge: "clé manquante",
      moveUpLabel: (c) => `Monter ${c}`,
      removeLabel: (c) => `Supprimer ${c}`,
      fallbackHint: "Si une clé est saturée ou échoue, la suivante prend le relais automatiquement.",
      models: "Choisir un modèle",
      favoriteWithoutKey: "Pas de clé ? Utilisez un chat IA gratuit",
      favoriteSummary: (c) => `Chat gratuit favori : ${c}`,
      favoriteGroupAriaLabel: "Application IA gratuite favorite",
      favoriteNone: "Aucune",
      favoriteHint: "Juste une préférence enregistrée. En choisir une ici n'ouvre jamais rien.",
      glossaryLinkText: "Nouveau dans les agents IA ? Qu'est-ce qu'un prompt, un modèle ou une clé API ?"
    },
    askExternally: {
      askButton: (c) => `Demander à ${c}`,
      openedPrefix: (c) => `${c} ouvert`,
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
      added: (c) => `${c} נוסף לרשימה.`,
      incompleteKey: "זה לא נראה כמו מפתח שלם. מעתיקים את כולו מהאתר של השירות.",
      missingAddress: "כותבים את הכתובת של Ollama.",
      knownKey: "המפתח הזה כבר ברשימה.",
      severalHint: "אפשר להוסיף כמה מפתחות, גם כמה מאותו שירות.",
      savedHeading: "המפתחות שלך",
      firstBadge: "ראשון",
      backupBadge: "גיבוי",
      missingKeyBadge: "חסר מפתח",
      moveUpLabel: (c) => `להעלות את ${c}`,
      removeLabel: (c) => `למחוק את ${c}`,
      fallbackHint: "אם מפתח עמוס או נכשל, עוברים לבד לבא אחריו.",
      models: "בחירת מודל",
      favoriteWithoutKey: "אין לי מפתח, להמשיך עם צ'אט חינמי",
      favoriteSummary: (c) => `צ'אט חינמי מועדף: ${c}`,
      favoriteGroupAriaLabel: "אפליקציית AI חינמית מועדפת",
      favoriteNone: "ללא",
      favoriteHint: "רק העדפה שמורה. בחירה כאן לא פותחת שום דבר.",
      glossaryLinkText: "חדשים בעולם סוכני ה-AI? מה זה פרומפט, מודל או מפתח API?"
    },
    askExternally: {
      askButton: (c) => `שאלו את ${c}`,
      openedPrefix: (c) => `${c} נפתח`,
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
function hd(c) {
  return md[c];
}
function vd(c) {
  return pd.includes(c) ? "rtl" : "ltr";
}
const Io = ["gemini", "groq", "anthropic", "openai", "ollama"], yd = ["gemini", "groq"];
function gd({ config: c, onConfigChange: x, strings: d }) {
  const [P, U] = Te.useState(Io[0]), [D, z] = Te.useState(""), [O, M] = Te.useState(null), H = Te.useRef(null), A = Te.useId(), K = ft[P], V = (O == null ? void 0 : O.isError) ?? !1, we = Te.useRef({ config: c, provider: P, value: D, onConfigChange: x });
  Te.useEffect(() => {
    we.current = { config: c, provider: P, value: D, onConfigChange: x };
  }), Te.useEffect(() => () => {
    const Y = we.current;
    ft[Y.provider].noKey || !$a(Y.value) || Y.onConfigChange(Ha(Y.config, Y.provider, Y.value));
  }, []);
  function Se(Y) {
    ft[Y].noKey ? z(c.ollamaUrl) : K.noKey && z(""), U(Y), M(null);
  }
  function te(Y) {
    var Ce;
    M({ text: Y, isError: !0 }), (Ce = H.current) == null || Ce.focus();
  }
  function J() {
    if (K.noKey ? !D.trim() : !$a(D)) {
      te(K.noKey ? d.missingAddress : d.incompleteKey);
      return;
    }
    if (Mo(c).some((Y) => Y.provider === P && Y.key === D.trim())) {
      te(d.knownKey);
      return;
    }
    x(Ha(c, P, D)), K.noKey || z(""), M({ text: d.added(K.name), isError: !1 });
  }
  return S.jsxs("div", { className: "md-key-form", children: [S.jsxs("label", { className: "md-step", htmlFor: `${A}-provider`, children: ["1. ", d.chooseStep] }), S.jsx("select", { id: `${A}-provider`, className: "md-select", value: P, onChange: (Y) => {
    const Ce = Io.find((Ke) => Ke === Y.target.value);
    Ce && Se(Ce);
  }, children: Io.map((Y) => S.jsxs("option", { value: Y, children: [ft[Y].name, yd.includes(Y) ? ` (${d.freeKey})` : "", ft[Y].noKey ? ` (${d.noKey})` : ""] }, Y)) }), S.jsxs("p", { className: "md-step", children: ["2.", " ", S.jsx("a", { className: "md-help-link", href: K.infoUrl, target: "_blank", rel: "noreferrer", children: K.noKey ? d.installStep : d.openSiteStep })] }), S.jsxs("label", { className: "md-step", htmlFor: `${A}-value`, children: ["3. ", K.noKey ? d.addressStep : d.pasteStep] }), S.jsx("input", { ref: H, id: `${A}-value`, className: "md-input", dir: "ltr", type: K.noKey ? "url" : "password", autoComplete: "off", spellCheck: !1, placeholder: K.placeholder, "aria-invalid": V, "aria-describedby": `${A}-message`, value: D, onChange: (Y) => {
    z(Y.target.value), M(null);
  }, onKeyDown: (Y) => {
    Y.key === "Enter" && J();
  } }), S.jsx("p", { id: `${A}-message`, role: "status", className: V ? "md-message md-message-error" : "md-message", children: O == null ? void 0 : O.text }), S.jsx("button", { type: "button", className: "md-add-btn", onClick: J, children: d.add })] });
}
const Va = 4;
function kd(c) {
  return c.length >= Va * 3 ? `•••• ${c.slice(-Va)}` : "••••";
}
function wd({ config: c, onConfigChange: x, strings: d }) {
  const P = Mo(c), U = P.filter((z) => z.isUsable);
  function D({ provider: z, key: O }) {
    return O !== null ? kd(O) : ft[z].noKey ? c.ollamaUrl : "";
  }
  return S.jsx("ol", { className: "md-key-list", children: P.map((z) => {
    const { name: O } = ft[z.provider], M = D(z), H = M ? `${O} ${M}` : O, A = U.indexOf(z) + 1;
    return S.jsxs("li", { className: "md-key-row", children: [S.jsx("span", { className: A === 1 ? "md-key-place md-key-place-first" : "md-key-place", children: A || "–" }), S.jsxs("span", { className: "md-key-name", children: [S.jsx("span", { className: "md-provider-name", children: O }), M && S.jsx("bdi", { className: "md-key-detail", children: M })] }), !z.isUsable && S.jsx("span", { className: "md-badge md-badge-missing", children: d.missingKeyBadge }), U.length > 1 && A === 1 && S.jsx("span", { className: "md-badge md-badge-first", children: d.firstBadge }), A > 1 && S.jsx("span", { className: "md-badge", children: d.backupBadge }), S.jsxs("span", { className: "md-key-actions", children: [A > 1 && S.jsx("button", { type: "button", className: "md-icon-btn md-icon-btn-accent", "aria-label": d.moveUpLabel(H), onClick: () => x(dd(c, z)), children: S.jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: S.jsx("path", { d: "M12 19V5M6 11l6-6 6 6" }) }) }), S.jsx("button", { type: "button", className: "md-icon-btn md-remove-btn", "aria-label": d.removeLabel(H), onClick: () => x(fd(c, z)), children: S.jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: S.jsx("path", { d: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" }) }) })] })] }, `${z.provider}/${z.key ?? ""}`);
  }) });
}
const Sd = 600;
function Ed({ credential: c, ollamaUrl: x, onChange: d }) {
  var K;
  const { provider: P, model: U } = c, D = ((K = c.apiKeys.find((V) => Ta(P, V))) == null ? void 0 : K.trim()) ?? "", z = Ta(P, D) ? `${P}|${D}|${x}` : null, [O, M] = Te.useState(null);
  Te.useEffect(() => {
    if (!z)
      return;
    const V = new AbortController(), we = setTimeout(() => {
      Xf({ provider: P, apiKey: D, ollamaUrl: x }, V.signal).then(
        (Se) => {
          !V.signal.aborted && Se.length > 0 && M({ source: z, models: Se });
        },
        // Offline, or a key the provider refuses: the bundled shortlist stays usable.
        () => {
        }
      );
    }, Sd);
    return () => {
      clearTimeout(we), V.abort();
    };
  }, [z, P, D, x]);
  const H = O && O.source === z ? O.models : qf(P), A = H.includes(U) ? H : [U, ...H];
  return S.jsx("select", { id: `md-model-${P}`, className: "md-select", value: U, onChange: (V) => d(V.target.value), children: A.map((V) => S.jsx("option", { value: V, children: V }, V)) });
}
const xd = "https://joka-7.github.io/ModelDispatcher/ai-glossary.html", Cd = Object.values(Sr);
function _d({ config: c, onConfigChange: x, externalChatFavorite: d, onExternalChatFavoriteChange: P, glossaryUrl: U = xd, locale: D = "en" }) {
  const z = hd(D).picker, O = c.providers.length > 0, M = Mo(c).filter(({ isUsable: A }) => A).length > 1, H = O || d ? z.favoriteSummary(d ? Sr[d].name : z.favoriteNone) : z.favoriteWithoutKey;
  return S.jsxs("div", { className: "md-picker", dir: vd(D), children: [O ? S.jsx("p", { className: "md-heading", children: z.addHeading }) : S.jsx("p", { className: "md-lead", children: z.intro }), S.jsx(gd, { config: c, onConfigChange: x, strings: z }), O ? S.jsxs(S.Fragment, { children: [S.jsx("p", { className: "md-heading", children: z.savedHeading }), S.jsx(wd, { config: c, onConfigChange: x, strings: z }), M && S.jsx("p", { className: "md-lead", children: z.fallbackHint }), S.jsx(Ka, { label: z.models, children: c.providers.map((A) => S.jsxs("div", { className: "md-field", children: [S.jsx("label", { htmlFor: `md-model-${A.provider}`, children: ft[A.provider].name }), S.jsx(Ed, { credential: A, ollamaUrl: c.ollamaUrl, onChange: (K) => x(Il(c, A.provider, { model: K })) })] }, A.provider)) })] }) : S.jsx("p", { className: "md-lead", children: z.severalHint }), S.jsx(Ka, { label: H, children: S.jsxs("div", { className: "md-favorite", role: "radiogroup", "aria-label": z.favoriteGroupAriaLabel, children: [S.jsxs("div", { className: "md-favorite-options", children: [S.jsxs("label", { className: "md-favorite-option", children: [S.jsx("input", { type: "radio", name: "md-external-chat-favorite", checked: d === null, onChange: () => P(null) }), z.favoriteNone] }), Cd.map((A) => S.jsxs("label", { className: "md-favorite-option", children: [S.jsx("input", { type: "radio", name: "md-external-chat-favorite", checked: d === A.id, onChange: () => P(A.id) }), A.name] }, A.id))] }), S.jsx("p", { className: "md-favorite-hint", children: z.favoriteHint })] }) }), S.jsx("a", { className: "md-glossary-link", href: U, target: "_blank", rel: "noreferrer", children: z.glossaryLinkText })] });
}
const qa = {
  he: {
    title: "אין לך מפתח, או שזה מסובך? אפשר גם בלי",
    how: "השאלה עוברת לצ'אט חינמי, והתשובה מופיעה שם ולא כאן.",
    choose: "באיזה צ'אט להשתמש?",
    chosen: (c) => `נבחר ${c}. בשיחה עם ה-AI שולחים שאלה, ואז לוחצים למעלה על ״AI ↗״.`,
    withKey: "יש לך מפתח? התשובות יופיעו כאן",
    whatKey: "מפתח הוא קוד אישי ששירות AI נותן לך, ויש גם בחינם.",
    keyNote: "המפתח נשמר רק בדפדפן הזה, ונשלח רק לשירות שלו."
  },
  en: {
    title: "No key, or is it too complicated? You can do without",
    how: "Your question goes to a free chat, and the answer is there, not here.",
    choose: "Which chat to use?",
    chosen: (c) => `${c} is chosen. In the chat with the AI send a question, then tap “AI ↗” at its top.`,
    withKey: "Have a key? The answers will be here",
    whatKey: "A key is a personal code that an AI service gives you. Some are free.",
    keyNote: "The key is kept only in this browser, and is sent only to its own service."
  },
  fr: {
    title: "Pas de clé, ou trop compliqué ? On peut s’en passer",
    how: "La question passe à un chat gratuit, et la réponse s’affiche là-bas, pas ici.",
    choose: "Quel chat utiliser ?",
    chosen: (c) => `${c} est choisi. Dans le chat avec l’IA, envoyez une question, puis appuyez en haut sur « IA ↗ ».`,
    withKey: "Vous avez une clé ? Les réponses seront ici",
    whatKey: "Une clé est un code personnel donné par un service d’IA. Certaines sont gratuites.",
    keyNote: "La clé reste dans ce navigateur, et n’est envoyée qu’à son propre service."
  }
}, Nd = Object.values(Sr);
function Pd({ locale: c }) {
  return /* @__PURE__ */ S.jsx("p", { className: "ai-key-note", children: qa[c].keyNote });
}
function zd({ locale: c, favorite: x, onFavoriteChange: d }) {
  const P = qa[c];
  return /* @__PURE__ */ S.jsxs(S.Fragment, { children: [
    /* @__PURE__ */ S.jsxs("section", { className: "no-key", "aria-labelledby": "no-key-title", children: [
      /* @__PURE__ */ S.jsx("h4", { id: "no-key-title", children: P.title }),
      /* @__PURE__ */ S.jsx("p", { children: P.how }),
      /* @__PURE__ */ S.jsx("p", { id: "no-key-choose", children: P.choose }),
      /* @__PURE__ */ S.jsx("div", { className: "no-key-chats", role: "group", "aria-labelledby": "no-key-choose", children: Nd.map(({ id: U, name: D }) => /* @__PURE__ */ S.jsx(
        "button",
        {
          type: "button",
          "aria-pressed": x === U,
          onClick: () => d(x === U ? null : U),
          children: D
        },
        U
      )) }),
      /* @__PURE__ */ S.jsx("p", { className: "no-key-chosen", role: "status", children: x && P.chosen(Sr[x].name) })
    ] }),
    /* @__PURE__ */ S.jsx("h4", { className: "with-key", children: P.withKey }),
    /* @__PURE__ */ S.jsx("p", { className: "with-key-what", children: P.whatKey })
  ] });
}
const Ba = { config: "shas-radar:ai-config" }, Wa = "shas-radar:ai-external-chat-favorite", Qa = "shas-radar:locale-changed";
function Za(c) {
  return c === "en" || c === "fr" || c === "he";
}
function Ld() {
  const c = document.documentElement.lang;
  return Za(c) ? c : "he";
}
function Td() {
  const [c, x] = Te.useState(Ld), [d, P] = Te.useState(() => Zf(Ba)), [U, D] = Te.useState(
    () => ed(void 0, Wa)
  );
  Te.useEffect(() => {
    function H(A) {
      const K = A.detail;
      typeof K == "string" && Za(K) && x(K);
    }
    return window.addEventListener(Qa, H), () => window.removeEventListener(Qa, H);
  }, []);
  function z(H) {
    P(H), Jf(H, void 0, Ba);
  }
  function O(H) {
    D(H), td(H, void 0, Wa);
  }
  const M = d.providers.length > 0;
  return /* @__PURE__ */ S.jsxs("div", { className: M ? void 0 : "without-key", children: [
    !M && /* @__PURE__ */ S.jsx(zd, { locale: c, favorite: U, onFavoriteChange: O }),
    /* @__PURE__ */ S.jsx(Pd, { locale: c }),
    /* @__PURE__ */ S.jsx(
      _d,
      {
        config: d,
        onConfigChange: z,
        externalChatFavorite: U,
        onExternalChatFavoriteChange: O,
        locale: c
      }
    )
  ] });
}
const Ya = document.getElementById("ai-model-picker-root");
Ya && cd.createRoot(Ya).render(
  /* @__PURE__ */ S.jsx(Te.StrictMode, { children: /* @__PURE__ */ S.jsx(Td, {}) })
);
