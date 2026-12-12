// node_modules/@lit/reactive-element/css-tag.js
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, ee = h.trustedTypes, te = ee ? ee.emptyScript : "", ne = h.reactiveElementPolyfillSupport, g = (e, t) => e, re = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? te : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, ie = (e, t) => !l(e, t), ae = {
	attribute: !0,
	type: String,
	converter: re,
	reflect: !1,
	useDefault: !1,
	hasChanged: ie
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var _ = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ae) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? ae;
	}
	static _$Ei() {
		if (this.hasOwnProperty(g("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(g("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(g("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? re : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? re : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? ie)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
_.elementStyles = [], _.shadowRootOptions = { mode: "open" }, _[g("elementProperties")] = /* @__PURE__ */ new Map(), _[g("finalized")] = /* @__PURE__ */ new Map(), ne?.({ ReactiveElement: _ }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var oe = globalThis, se = (e) => e, v = oe.trustedTypes, ce = v ? v.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, le = "$lit$", y = `lit$${Math.random().toFixed(9).slice(2)}$`, ue = "?" + y, de = `<${ue}>`, b = document, x = () => b.createComment(""), S = (e) => e === null || typeof e != "object" && typeof e != "function", fe = Array.isArray, pe = (e) => fe(e) || typeof e?.[Symbol.iterator] == "function", me = "[ 	\n\f\r]", C = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, he = /-->/g, ge = />/g, w = RegExp(`>|${me}(?:([^\\s"'>=/]+)(${me}*=${me}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), _e = /'/g, ve = /"/g, ye = /^(?:script|style|textarea|title)$/i, T = ((e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}))(1), E = Symbol.for("lit-noChange"), D = Symbol.for("lit-nothing"), be = /* @__PURE__ */ new WeakMap(), O = b.createTreeWalker(b, 129);
function xe(e, t) {
	if (!fe(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ce === void 0 ? t : ce.createHTML(t);
}
var Se = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = C;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === C ? c[1] === "!--" ? o = he : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = w) : (ye.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = w) : o = ge : o === w ? c[0] === ">" ? (o = i ?? C, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? w : c[3] === "\"" ? ve : _e) : o === ve || o === _e ? o = w : o === he || o === ge ? o = C : (o = w, i = void 0);
		let d = o === w && e[t + 1].startsWith("/>") ? " " : "";
		a += o === C ? n + de : l >= 0 ? (r.push(s), n.slice(0, l) + le + n.slice(l) + y + d) : n + y + (l === -2 ? t : d);
	}
	return [xe(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Ce = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Se(t, n);
		if (this.el = e.createElement(l, r), O.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = O.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(le)) {
					let t = u[o++], n = i.getAttribute(e).split(y), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ee : r[1] === "?" ? De : r[1] === "@" ? Oe : A
					}), i.removeAttribute(e);
				} else e.startsWith(y) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ye.test(i.tagName)) {
					let e = i.textContent.split(y), t = e.length - 1;
					if (t > 0) {
						i.textContent = v ? v.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], x()), O.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], x());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ue) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(y, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += y.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = b.createElement("template");
		return n.innerHTML = e, n;
	}
};
function k(e, t, n = e, r) {
	if (t === E) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = S(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = k(e, i._$AS(e, t.values), i, r)), t;
}
var we = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? b).importNode(t, !0);
		O.currentNode = r;
		let i = O.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Te(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ke(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = O.nextNode(), a++);
		}
		return O.currentNode = b, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Te = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = D, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = k(this, e, t), S(e) ? e === D || e == null || e === "" ? (this._$AH !== D && this._$AR(), this._$AH = D) : e !== this._$AH && e !== E && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? pe(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== D && S(this._$AH) ? this._$AA.nextSibling.data = e : this.T(b.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Ce.createElement(xe(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new we(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = be.get(e.strings);
		return t === void 0 && be.set(e.strings, t = new Ce(e)), t;
	}
	k(t) {
		fe(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(x()), this.O(x()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = se(e).nextSibling;
			se(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, A = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = D, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = D;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = k(this, e, t, 0), a = !S(e) || e !== this._$AH && e !== E, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = k(this, r[n + o], t, o), s === E && (s = this._$AH[o]), a ||= !S(s) || s !== this._$AH[o], s === D ? e = D : e !== D && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === D ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ee = class extends A {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === D ? void 0 : e;
	}
}, De = class extends A {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== D);
	}
}, Oe = class extends A {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = k(this, e, t, 0) ?? D) === E) return;
		let n = this._$AH, r = e === D && n !== D || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== D && (n === D || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ke = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		k(this, e);
	}
};
(0, oe.litHtmlPolyfillSupport)?.(Ce, Te), (oe.litHtmlVersions ??= []).push("3.3.3");
var Ae = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Te(t.insertBefore(x(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, je = globalThis, j = class extends _ {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ae(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return E;
	}
};
j._$litElement$ = !0, j.finalized = !0, je.litElementHydrateSupport?.({ LitElement: j }), (0, je.litElementPolyfillSupport)?.({ LitElement: j }), (je.litElementVersions ??= []).push("4.2.2");
// src/core/parts/typography.ts
var Me = o`var(--ha-font-size-m, 14px)`, M = o`var(--ha-font-size-s, 12px)`;
// src/core/parts/index.ts
function Ne(e) {
	switch (e) {
		case "success": return "success";
		case "failure":
		case "error": return "failure";
		case "pending": return "pending";
		default: return "neutral";
	}
}
function Pe(e) {
	return T`<span class="dot dot--${Ne(e)}" aria-hidden="true"></span>`;
}
function Fe(e) {
	return e ? T`<span class="dot" style="background: ${e}" aria-hidden="true"></span>` : T`<span class="dot dot--neutral" aria-hidden="true"></span>`;
}
function Ie(e) {
	let t = {
		up: "▲",
		down: "▼",
		flat: "▬"
	}[e.direction], n = e.direction !== "flat" && e.percent !== null ? ` ${Math.round(Math.abs(e.percent))} %` : "";
	return T`<span class="trend trend--${e.direction}">${t}${n}</span>`;
}
var Le = o`
  .dot {
    display: inline-block;
    width: 0.6em;
    height: 0.6em;
    border-radius: 50%;
    background: var(--disabled-text-color);
  }
  .dot--success {
    background: var(--success-color, var(--state-active-color));
  }
  .dot--failure {
    background: var(--error-color);
  }
  .dot--pending {
    background: var(--warning-color);
  }
  .trend {
    font-size: ${M};
    color: var(--secondary-text-color);
  }
  .trend--up {
    color: var(--success-color, var(--primary-text-color));
  }
  .trend--down {
    color: var(--error-color);
  }
`, Re = {
	device_not_found: "Gerät nicht gefunden",
	no_devices: "Keine Geräte",
	no_matching_devices: "Kein Gerät passt zum Filter",
	choose_devices: "Wähle Geräte oder eine Integration",
	unavailable: "Nicht verfügbar",
	stars: "Sterne",
	forks: "Forks",
	issues: "Issues",
	pull_requests: "Pull Requests",
	commits_this_month: "Commits im Monat",
	release: "Release",
	ci: "CI",
	device: "Gerät",
	vs_last_month: "ggü. Vormonat",
	contributions: "Contributions im Monat",
	current_streak: "Aktuelle Streak",
	longest_streak: "Längste Streak",
	top_language: "Top-Sprache",
	issues_open: "Offen",
	issues_overdue: "Überfällig",
	issues_critical_open: "Kritisch",
	issues_created_7d: "Erstellt (7 Tage)",
	issues_resolved_7d: "Gelöst (7 Tage)",
	no_issues: "Keine Issues",
	more: "weitere",
	show_less: "Weniger anzeigen",
	open_in_youtrack: "In YouTrack öffnen",
	open_issue: "Issue öffnen",
	priority: "Priorität",
	no_issue_list: "Dieser Sensor listet keine Issues. Wähle einen Abfrage-Sensor.",
	entity_not_found: "Entität nicht gefunden",
	visitors: "Besucher",
	views: "Aufrufe",
	workflow: "Workflow",
	runs_today: "Läufe heute",
	downloads: "Downloads",
	days_since_commit: "Tage seit Commit",
	days_since_release: "Tage seit Release",
	editor_device: "Gerät",
	editor_layout: "Layout",
	editor_fields: "Felder",
	editor_columns: "Spalten",
	editor_name: "Name",
	editor_show_title: "Titel anzeigen",
	editor_title: "Titel",
	editor_device_title: "Titel der Namensspalte",
	editor_show_status: "Status anzeigen",
	editor_sort_by: "Sortieren nach",
	editor_sort_order: "Reihenfolge",
	editor_max_height: "Maximale Höhe",
	editor_max_items: "Maximale Anzahl",
	editor_show_when_clean: "Auch ohne Meldungen anzeigen",
	editor_entity: "Entität",
	editor_sensor: "Sensor",
	editor_icon: "Icon",
	editor_color: "Farbe",
	layout_compact: "Kompakt",
	layout_standard: "Standard",
	layout_list: "Liste",
	layout_auto: "Automatisch",
	layout_table: "Tabelle",
	layout_stacked: "Gestapelt",
	order_asc: "Aufsteigend",
	order_desc: "Absteigend",
	editor_shorten_names: "Namen kürzen",
	titles_text: "Text",
	titles_icon: "Icon",
	titles_icon_text: "Icon und Text",
	editor_column_titles: "Spaltentitel",
	align_left: "Links",
	align_center: "Zentriert",
	align_right: "Rechts",
	editor_align: "Ausrichtung",
	editor_format_type: "Format",
	format_type_none: "Unverändert",
	format_type_number: "Zahl",
	format_type_text: "Text",
	format_type_date: "Datum",
	editor_format_decimals: "Nachkommastellen",
	editor_format_grouping: "Tausendertrennzeichen",
	editor_format_unit: "Einheit",
	editor_format_style: "Datumsstil",
	format_style_short: "Kurz",
	format_style_long: "Lang",
	format_style_relative: "Relativ",
	action_default: "Standard",
	editor_title_color: "Titelfarbe",
	badge_count: "Anzahl Treffer",
	editor_expandable: "Aufklappbar",
	editor_platform: "Integration",
	editor_devices: "Geräte",
	platform_none: "Nur gewählte Geräte",
	editor_link: "Name verlinken mit",
	editor_link_url: "Link-URL",
	editor_badge: "Badge im Titel",
	link_none: "Kein Link",
	link_device: "Geräteseite",
	editor_tap_action: "Tipp-Aktion",
	editor_hold_action: "Halten-Aktion",
	action_none: "Keine",
	action_more_info: "Mehr Infos",
	action_fire_dom_event: "Eigenes Popup (YAML)",
	editor_status: "Status-Regeln",
	editor_field: "Sensor",
	editor_operator: "Bedingung",
	editor_value: "Wert",
	editor_state: "Status",
	state_success: "In Ordnung",
	state_pending: "Warnung",
	state_failure: "Fehler",
	state_none: "Kein Status",
	editor_selection: "Angezeigte Geräte",
	selection_devices: "Geräte wählen",
	selection_filter: "Filtern",
	editor_filter: "Filter-Regeln",
	editor_filter_match: "Ein Gerät muss erfüllen",
	filter_match_all: "Alle Regeln",
	filter_match_any: "Mindestens eine Regel",
	editor_section_general: "Allgemein",
	editor_section_appearance: "Darstellung",
	editor_section_format: "Format",
	editor_section_behaviour: "Verhalten",
	editor_format_abbreviate: "Abkürzen (12.5k)",
	format_style_none: "Unverändert",
	format_detected_number: "erkannt: Zahl",
	format_detected_text: "erkannt: Text",
	format_detected_date: "erkannt: Datum",
	format_detected_unknown: "Typ nicht erkannt",
	column_title: "Spalte",
	column_add: "Spalte hinzufügen",
	column_edit: "Bearbeiten",
	column_delete: "Löschen",
	column_back: "Zurück"
}, ze = {
	device_not_found: "Device not found",
	no_devices: "No devices",
	no_matching_devices: "No device matches the filter",
	choose_devices: "Choose devices or an integration",
	unavailable: "Unavailable",
	stars: "Stars",
	forks: "Forks",
	issues: "Issues",
	pull_requests: "Pull requests",
	commits_this_month: "Commits this month",
	release: "Release",
	ci: "CI",
	device: "Device",
	vs_last_month: "vs last month",
	contributions: "Contributions this month",
	current_streak: "Current streak",
	longest_streak: "Longest streak",
	top_language: "Top language",
	issues_open: "Open",
	issues_overdue: "Overdue",
	issues_critical_open: "Critical",
	issues_created_7d: "Created (7 days)",
	issues_resolved_7d: "Resolved (7 days)",
	no_issues: "No issues",
	more: "more",
	show_less: "Show less",
	open_in_youtrack: "Open in YouTrack",
	open_issue: "Open issue",
	priority: "Priority",
	no_issue_list: "This sensor lists no issues. Choose a query sensor.",
	entity_not_found: "Entity not found",
	visitors: "Visitors",
	views: "Views",
	workflow: "Workflow",
	runs_today: "Runs today",
	downloads: "Downloads",
	days_since_commit: "Days since commit",
	days_since_release: "Days since release",
	editor_device: "Device",
	editor_layout: "Layout",
	editor_fields: "Fields",
	editor_columns: "Columns",
	editor_name: "Name",
	editor_show_title: "Show title",
	editor_title: "Title",
	editor_device_title: "Title of the name column",
	editor_show_status: "Show status",
	editor_sort_by: "Sort by",
	editor_sort_order: "Sort order",
	editor_max_height: "Maximum height",
	editor_max_items: "Maximum items",
	editor_show_when_clean: "Show when all clear",
	editor_entity: "Entity",
	editor_sensor: "Sensor",
	editor_icon: "Icon",
	editor_color: "Color",
	layout_compact: "Compact",
	layout_standard: "Standard",
	layout_list: "List",
	layout_auto: "Automatic",
	layout_table: "Table",
	layout_stacked: "Stacked",
	order_asc: "Ascending",
	order_desc: "Descending",
	editor_shorten_names: "Shorten names",
	titles_text: "Text",
	titles_icon: "Icon",
	titles_icon_text: "Icon and text",
	editor_column_titles: "Column titles",
	align_left: "Left",
	align_center: "Centre",
	align_right: "Right",
	editor_align: "Alignment",
	editor_format_type: "Format",
	format_type_none: "As is",
	format_type_number: "Number",
	format_type_text: "Text",
	format_type_date: "Date",
	editor_format_decimals: "Decimals",
	editor_format_grouping: "Thousands separator",
	editor_format_unit: "Unit",
	editor_format_style: "Date style",
	format_style_short: "Short",
	format_style_long: "Long",
	format_style_relative: "Relative",
	action_default: "Default",
	editor_title_color: "Title colour",
	badge_count: "Number of matches",
	editor_expandable: "Expandable",
	editor_platform: "Integration",
	editor_devices: "Devices",
	platform_none: "Selected devices only",
	editor_link: "Link name to",
	editor_link_url: "Link URL",
	editor_badge: "Badge in title",
	link_none: "No link",
	link_device: "Device page",
	editor_tap_action: "Tap action",
	editor_hold_action: "Hold action",
	action_none: "None",
	action_more_info: "More info",
	action_fire_dom_event: "Custom popup (YAML)",
	editor_status: "Status rules",
	editor_field: "Sensor",
	editor_operator: "Condition",
	editor_value: "Value",
	editor_state: "Status",
	state_success: "OK",
	state_pending: "Warning",
	state_failure: "Error",
	state_none: "No status",
	editor_selection: "Listed devices",
	selection_devices: "Choose devices",
	selection_filter: "Filter",
	editor_filter: "Filter rules",
	editor_filter_match: "A device has to match",
	filter_match_all: "All rules",
	filter_match_any: "At least one rule",
	editor_section_general: "General",
	editor_section_appearance: "Appearance",
	editor_section_format: "Format",
	editor_section_behaviour: "Behaviour",
	editor_format_abbreviate: "Abbreviate (12.5k)",
	format_style_none: "As is",
	format_detected_number: "detected: number",
	format_detected_text: "detected: text",
	format_detected_date: "detected: date",
	format_detected_unknown: "type not detected",
	column_title: "Column",
	column_add: "Add column",
	column_edit: "Edit",
	column_delete: "Delete",
	column_back: "Back"
}, Be = {
	en: ze,
	de: Re
};
function N(e, t) {
	let n = `editor_${t}`, r = (Be[e.locale.language.toLowerCase().split("-")[0] ?? "en"] ?? ze)[n] ?? ze[n];
	if (r) return r;
	let i = t.replace(/_/g, " ");
	return i.charAt(0).toUpperCase() + i.slice(1);
}
function P(e, t) {
	return (Be[e.locale.language.toLowerCase().split("-")[0] ?? "en"] ?? ze)[t];
}
// src/core/base-card.ts
var F = class extends j {
	static {
		this.requiredKeys = [];
	}
	static {
		this.properties = {
			hass: { attribute: !1 },
			config: { state: !0 }
		};
	}
	static {
		this.styles = [Le, o`
      ha-card {
        padding: 12px 16px;
      }
      .message {
        color: var(--secondary-text-color);
      }
      .message--error {
        color: var(--error-color);
      }
    `];
	}
	setConfig(e) {
		let t = this.constructor.requiredKeys.filter((t) => e[t] === void 0);
		if (t.length > 0) throw Error(`Missing required option: ${t.join(", ")}`);
		this.config = e;
	}
	getCardSize() {
		return 3;
	}
	getGridOptions() {
		return {
			columns: 6,
			rows: "auto",
			min_columns: 3
		};
	}
	renderMessage(e, t = !1) {
		let n = this.hass ? P(this.hass, e) : e;
		return T`<ha-card
      ><div class="message ${t ? "message--error" : ""}">${n}</div></ha-card
    >`;
	}
	render() {
		return !this.config || !this.hass ? D : this.renderContent();
	}
}, Ve = 1;
function He(e) {
	return e === null || !Number.isFinite(e) ? {
		direction: "flat",
		percent: null
	} : Math.abs(e) <= Ve ? {
		direction: "flat",
		percent: e
	} : {
		direction: e > 0 ? "up" : "down",
		percent: e
	};
}
var Ue = /* @__PURE__ */ new Set([
	"unknown",
	"unavailable",
	""
]);
function We(e) {
	return e === void 0 || Ue.has(e);
}
function I(e) {
	if (e === void 0 || e.trim() === "") return null;
	let t = Number(e);
	return Number.isFinite(t) ? t : null;
}
function Ge(e) {
	let t = I(e);
	return t === null ? "—" : Math.abs(t) < 1e3 ? String(t) : `${Number((t / 1e3).toFixed(1))}k`;
}
var Ke = [
	["year", 31536e3],
	["month", 2592e3],
	["day", 86400],
	["hour", 3600],
	["minute", 60]
];
function qe(e, t, n) {
	let r = new Date(e).getTime();
	if (Number.isNaN(r)) return "—";
	let i = Math.round((r - t.getTime()) / 1e3), a = new Intl.RelativeTimeFormat(n, { numeric: "auto" });
	for (let [e, t] of Ke) if (Math.abs(i) >= t) return a.format(Math.round(i / t), e);
	return a.format(i, "second");
}
var Je = [
	"short",
	"long",
	"relative"
], Ye = 10, Xe = 20;
function Ze(e) {
	if (typeof e == "number" && Number.isFinite(e)) return Math.min(Ye, Math.max(0, Math.round(e)));
}
function Qe(e) {
	return e === "" ? !1 : typeof e == "boolean" || typeof e == "string" ? e : void 0;
}
function $e(e) {
	if (typeof e != "object" || !e || Array.isArray(e)) return;
	let t = e, n = Ze(t.decimals), r = Qe(t.grouping), i = typeof t.unit == "string" && t.unit !== "" ? t.unit : void 0, a = Je.find((e) => e === t.style);
	switch (t.type) {
		case "text": return {
			type: "text",
			...i && { unit: i }
		};
		case "date": return {
			type: "date",
			style: a ?? "short"
		};
		case "number": {
			let e = t.abbreviate === !0, a = n ?? (e ? void 0 : 0);
			return {
				type: "number",
				...a !== void 0 && { decimals: a },
				grouping: r ?? "'",
				...e && { abbreviate: e },
				...i && { unit: i }
			};
		}
		case void 0: {
			let e = {
				...n !== void 0 && { decimals: n },
				...r !== void 0 && { grouping: r },
				...i && { unit: i },
				...a && { style: a }
			};
			return Object.keys(e).length > 0 ? {
				type: "auto",
				...e
			} : void 0;
		}
		default: return;
	}
}
var et = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
function tt(e) {
	let t = typeof e == "number" ? e : I(e);
	return t !== null && Number.isFinite(t) ? t : null;
}
function nt(e) {
	return typeof e == "number" || I(e) !== null ? "number" : et.test(e) && !Number.isNaN(Date.parse(e)) ? "date" : "text";
}
function rt(e, t, n, r, i) {
	let a = new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: r,
		useGrouping: i !== !1
	});
	return typeof i == "string" ? a.formatToParts(e).map((e) => e.type === "group" ? i : e.value).join("") : a.format(e);
}
function it(e, t, n) {
	let { decimals: r, grouping: i, abbreviate: a } = e;
	return a && Math.abs(t) >= 1e3 ? `${rt(t / 1e3, n, r ?? 0, r ?? 1, !1)}k` : rt(t, n, r ?? 0, r ?? Xe, i);
}
function at(e, t, n, r) {
	if (typeof e == "string" && nt(e) === "date") switch (t) {
		case "relative": return qe(e, r ?? /* @__PURE__ */ new Date(), n);
		case "long": return new Intl.DateTimeFormat(n, {
			dateStyle: "long",
			timeStyle: "short"
		}).format(Date.parse(e));
		default: return new Intl.DateTimeFormat(n, { dateStyle: "medium" }).format(Date.parse(e));
	}
}
function ot(e, t, n, r) {
	let i = tt(t);
	if (i === null) return e.style && at(t, e.style, n, r);
	let { decimals: a, grouping: o } = e;
	if (a !== void 0 || o !== void 0) return rt(i, n, a ?? 0, a ?? Xe, o ?? !1);
}
function st(e, t, n, r) {
	switch (e.type) {
		case "text": return String(t);
		case "number": {
			let r = tt(t);
			return r === null ? void 0 : it(e, r, n);
		}
		case "date": return at(t, e.style, n, r);
		case "auto": return ot(e, t, n, r);
	}
}
function L(e) {
	if (typeof e != "string" || !e.startsWith("https://")) return !1;
	try {
		return new URL(e).protocol === "https:";
	} catch {
		return !1;
	}
}
// src/core/resolver.ts
function R(e, t, n) {
	let r = {};
	for (let i of Object.values(e.entities)) {
		if (i.device_id !== t || n !== void 0 && i.platform !== n) continue;
		let a = e.states[i.entity_id];
		a && (r[i.translation_key || i.entity_id] = a);
	}
	return r;
}
function ct(e, t) {
	let n = /* @__PURE__ */ new Set();
	for (let r of Object.values(e.entities)) r.platform === t && r.device_id && n.add(r.device_id);
	return [...n].map((t) => {
		let n = e.devices[t];
		return {
			id: t,
			name: n?.name_by_user ?? n?.name ?? t
		};
	}).sort((e, t) => e.name.localeCompare(t.name));
}
// src/core/fields.ts
var lt = {
	stars: "stars",
	forks: "forks",
	open_issues: "issues",
	open_pull_requests: "pull_requests",
	commits_this_month: "commits_this_month",
	commits_vs_last_month: "vs_last_month",
	ci_state: "ci",
	latest_release: "release",
	days_since_last_commit: "days_since_commit",
	days_since_last_release: "days_since_release",
	unique_visitors_14d: "visitors",
	views_14d: "views",
	actions_last_result: "workflow",
	actions_runs_today: "runs_today",
	total_downloads: "downloads",
	contributions_this_month: "contributions",
	current_streak: "current_streak",
	longest_streak: "longest_streak",
	top_language: "top_language",
	issues_open: "issues_open",
	issues_overdue: "issues_overdue",
	issues_critical_open: "issues_critical_open",
	issues_created_7d: "issues_created_7d",
	issues_resolved_7d: "issues_resolved_7d"
}, ut = [
	"blue",
	"purple",
	"teal",
	"orange",
	"pink",
	"green",
	"indigo",
	"amber"
], z = {
	success: "var(--success-color, var(--green-color))",
	failure: "var(--error-color, var(--red-color))",
	pending: "var(--warning-color, var(--amber-color))"
}, dt = /* @__PURE__ */ new Set([
	"friendly_name",
	"unit_of_measurement",
	"device_class",
	"icon",
	"state_class",
	"entity_picture",
	"supported_features",
	"attribution",
	"options",
	"restored",
	"editable"
]);
function B(e) {
	if (typeof e != "string") {
		if (e.attribute === void 0 && e.key.includes(":")) {
			let [t = "", ...n] = e.key.split(":");
			return {
				...e,
				key: t,
				attribute: n.join(":")
			};
		}
		return e;
	}
	let [t = "", ...n] = e.split(":");
	return n.length > 0 ? {
		key: t,
		attribute: n.join(":")
	} : { key: t };
}
function V(e) {
	return e.attribute ? `${e.key}:${e.attribute}` : e.key;
}
function H(e) {
	let t = e.replace(/_/g, " ");
	return t.charAt(0).toUpperCase() + t.slice(1);
}
function ft(e) {
	let t = 0;
	for (let n of e) t = t * 31 + n.charCodeAt(0) >>> 0;
	return t;
}
function pt(e) {
	return `var(--${e}-color)`;
}
function U(e) {
	return /^[a-z-]+$/.test(e) ? pt(e) : e;
}
function mt(e) {
	return pt(ut[ft(e) % ut.length] ?? "blue");
}
function ht(e, t) {
	return e.color ? /^[a-z-]+$/.test(e.color) ? pt(e.color) : e.color : t ? z[t] : mt(e.key);
}
function gt(e, t, n, r) {
	let i = lt[t];
	if (i) return P(e, i);
	let a = n.attributes.friendly_name;
	return typeof a == "string" && a.trim() !== "" && (r && a.startsWith(`${r} `) ? a.slice(r.length + 1) : a).trim() || H(t);
}
function _t(e, t, n, r) {
	let i = n.attributes.friendly_name;
	if (typeof i == "string" && i.trim() !== "") {
		let e = r && i.startsWith(`${r} `) ? i.slice(r.length + 1) : i;
		if (e.trim() !== "") return e.trim();
	}
	return gt(e, t, n, r);
}
function vt(e, t) {
	if (t === "success") return "success";
	if (t === "failure" || t === "error") return "failure";
	if (t === "pending" || t === "queued") return "pending";
	if (e.startsWith("has_") && t === "on") return "failure";
	let n = I(t);
	if (n !== null) {
		if (/(overdue|critical|failing|stale)/.test(e)) return n > 0 ? "failure" : void 0;
		if (/(_vs_|trend)/.test(e)) {
			if (n > 1) return "success";
			if (n < -1) return "failure";
		}
	}
}
function yt(e) {
	if (typeof e == "number") return Math.abs(e) >= 1e3 ? Ge(String(e)) : String(e);
	if (typeof e == "string") return e.trim() === "" ? void 0 : e;
	if (typeof e == "boolean") return e ? "✓" : "–";
	if (Array.isArray(e)) return String(e.length);
}
function bt(e, t) {
	let n = t.attributes.unit_of_measurement, r = typeof n == "string" && n !== "" ? n : void 0, i = I(t.state);
	return i === null ? { value: e.formatEntityState?.(t) ?? t.state } : r ? {
		value: String(i),
		unit: r
	} : { value: Math.abs(i) >= 1e3 ? Ge(t.state) : String(i) };
}
function xt(e, t, n) {
	if (e.type !== "date") return (e.type === "auto" ? nt(t) !== "date" : n) ? e.unit : void 0;
}
function St(e, t, n, r) {
	return n.flatMap((n) => {
		let i = t[n.key];
		if (!i || We(i.state)) return [];
		let a, o;
		if (n.attribute) {
			let e = i.attributes[n.attribute], t = yt(e);
			if (t === void 0) return [];
			a = { value: t }, o = typeof e == "number" ? e : t;
		} else a = bt(e, i), o = I(i.state) ?? i.state;
		let s = $e(n.format), c = s ? st(s, o, e.locale.language) : void 0;
		c !== void 0 && (a = {
			...a,
			value: c
		});
		let l = s && xt(s, o, c !== void 0);
		l && (a = {
			...a,
			unit: l
		});
		let u = n.attribute ? void 0 : vt(n.key, i.state), d = n.name ?? (n.attribute ? `${gt(e, n.key, i, r)} › ${H(n.attribute)}` : gt(e, n.key, i, r)), f = n.name ?? (n.attribute ? `${_t(e, n.key, i, r)} › ${H(n.attribute)}` : _t(e, n.key, i, r)), p = n.trend ? t[n.trend]?.state : void 0, m = {
			id: V(n),
			label: d,
			entityLabel: f,
			...a,
			raw: o,
			color: ht(n, u),
			stateObj: i
		};
		return n.icon && (m.icon = n.icon), s?.type === "text" && c !== void 0 && (m.textual = !0), n.attribute && (m.attribute = n.attribute), u && (m.tone = u), p !== void 0 && (m.trend = He(I(p))), [m];
	});
}
function Ct(e) {
	for (let t of [
		"failure",
		"pending",
		"success"
	]) if (e.some((e) => e.tone === t)) return z[t];
}
function wt(e, t) {
	let n = e.devices[t]?.name ?? void 0, r = [], i = /* @__PURE__ */ new Set();
	for (let a of Object.values(e.entities)) {
		if (a.device_id !== t) continue;
		let o = e.states[a.entity_id];
		if (!o) continue;
		let s = a.translation_key || a.entity_id;
		if (i.has(s)) continue;
		i.add(s);
		let c = _t(e, s, o, n);
		r.push({
			value: s,
			label: c
		});
		for (let [e, t] of Object.entries(o.attributes)) dt.has(e) || yt(t) === void 0 || Array.isArray(t) || r.push({
			value: `${s}:${e}`,
			label: `${c} › ${H(e)}`
		});
	}
	return r.sort((e, t) => {
		let n = e.value.split(":")[0] ?? "", r = t.value.split(":")[0] ?? "";
		return n === r ? e.value.localeCompare(t.value) : n.localeCompare(r);
	});
}
function Tt(e) {
	return typeof e == "number" ? "number" : typeof e == "string" ? We(e.trim()) ? void 0 : nt(e) : typeof e == "boolean" ? "text" : Array.isArray(e) ? "number" : void 0;
}
function Et({ attributes: e }) {
	let t = e.device_class;
	return t === "timestamp" || t === "date" ? "date" : e.unit_of_measurement || e.state_class ? "number" : void 0;
}
function Dt(e, t, n, r) {
	let i = [];
	for (let a of t) {
		let t = R(e, a)[n];
		if (!t) continue;
		let o = Tt(r ? t.attributes[r] : t.state);
		if (o) return o;
		i.push(t);
	}
	return r ? void 0 : i.map(Et).find(Boolean);
}
// src/core/parts/header.ts
var Ot = o`
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .header--badge-only {
    justify-content: flex-end;
  }
  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .badge {
    flex: none;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: ${M};
    color: var(--secondary-text-color);
    background: var(--secondary-background-color);
  }
  .badge--colored {
    color: var(--c);
    background: color-mix(in srgb, var(--c) 16%, transparent);
  }
  .name {
    font-size: ${Me};
    font-weight: 500;
    color: var(--primary-text-color);
  }
  .name a {
    color: inherit;
    text-decoration: none;
  }
  .name a:hover {
    text-decoration: underline;
  }
`, kt = /^(done|fixed|verified|resolved|closed|complete|completed|erledigt|behoben|geschlossen|gelöst)/i, At = /(progress|review|testing|test|doing|implement|bearbeitung|prüf)/i, jt = /(blocked|won'?t|rejected|duplicate|obsolete|blockiert|abgelehnt)/i, Mt = /^(open|submitted|new|to ?do|backlog|offen|neu)/i, Nt = /(show-?stopper|blocker|critical|kritisch)/i, Pt = /(major|high|hoch|wichtig)/i, Ft = /(minor|low|trivial|niedrig|gering)/i;
function It(e, t) {
	if (!t) return;
	let n = e.trim().toLowerCase(), r = Object.keys(t).find((e) => e.trim().toLowerCase() === n), i = r ? t[r] : void 0;
	return i ? U(i) : void 0;
}
function Lt(e, t) {
	return It(e, t) || (kt.test(e) ? z.success : jt.test(e) ? z.failure : At.test(e) ? z.pending : Mt.test(e) ? U("blue") : mt(e));
}
function Rt(e, t) {
	return It(e, t) || (Nt.test(e) ? z.failure : Pt.test(e) ? z.pending : Ft.test(e) ? "var(--disabled-text-color)" : "var(--divider-color)");
}
// src/core/status.ts
var zt = [
	"=",
	"!=",
	">",
	">=",
	"<",
	"<=",
	"contains"
], Bt = [
	"success",
	"pending",
	"failure",
	"none"
], Vt = /* @__PURE__ */ new Set([
	"success",
	"pending",
	"failure"
]);
function Ht(e) {
	let t = e.trim();
	if (t === "" || t.toLowerCase() === "none" || /[;{}"<>]/.test(t)) return {};
	let n = t.toLowerCase();
	if (Vt.has(n)) {
		let e = n;
		return {
			tone: e,
			color: z[e]
		};
	}
	return { color: U(t) };
}
function Ut(e, t) {
	let n = B(t), r = e[n.key];
	if (r && !We(r.state)) return n.attribute ? r.attributes[n.attribute] : r.state;
}
function Wt(e, t, n) {
	if (e == null) return !1;
	let r = String(e).toLowerCase(), i = String(n ?? "").toLowerCase();
	if (t === "contains") return r.includes(i);
	let a = I(String(e)), o = I(String(n));
	if (a !== null && o !== null) switch (t) {
		case "=": return a === o;
		case "!=": return a !== o;
		case ">": return a > o;
		case ">=": return a >= o;
		case "<": return a < o;
		case "<=": return a <= o;
	}
	return t === "=" ? r === i : t === "!=" && r !== i;
}
function Gt(e, t) {
	return Wt(Ut(t, e.field), e.operator ?? "=", e.value);
}
function Kt(e, t) {
	let n = e.find((e) => Gt(e, t));
	return n ? Ht(n.state) : {};
}
function qt(e, t, n) {
	if (e.length === 0) return !0;
	let r = (e) => Gt(e, n);
	return t === "any" ? e.some(r) : e.every(r);
}
// src/core/editor.ts
function Jt(e, t) {
	let n = [];
	for (let r = 0; r < e.length; r++) {
		let i = e[r], a = e[r + 1];
		a && t.some(([e, t]) => i.name === e && a.name === t) ? (n.push({
			name: "",
			type: "grid",
			schema: [i, a]
		}), r++) : n.push(i);
	}
	return n;
}
function W(e, t, n, r) {
	return {
		name: r,
		selector: { select: {
			mode: "dropdown",
			options: n.map((n) => ({
				value: n,
				label: e ? P(e, `${t}_${n}`) : n
			}))
		} }
	};
}
function Yt(e, t, n = "layout") {
	return W(e, "layout", t, n);
}
function Xt(e, t, n = "fields") {
	let r = (t) => e ? N(e, t) : t;
	return {
		name: n,
		selector: { object: {
			multiple: !0,
			label_field: "key",
			fields: {
				key: {
					label: r("sensor"),
					required: !0,
					selector: { select: {
						mode: "dropdown",
						custom_value: !0,
						options: t
					} }
				},
				name: {
					label: r("name"),
					selector: { text: {} }
				},
				icon: {
					label: r("icon"),
					selector: { icon: {} }
				},
				color: {
					label: r("color"),
					selector: { ui_color: {} }
				}
			}
		} }
	};
}
function Zt(e, t, n = "fields") {
	return Xt(e, e && t ? wt(e, t) : [], n);
}
function Qt(e, t) {
	if (!e) return {
		hasDevicePage: !1,
		attributeUrls: []
	};
	let n = t.some((t) => L(e.devices[t]?.configuration_url)), r = /* @__PURE__ */ new Map();
	for (let n of t) for (let t of wt(e, n)) {
		let [i, a] = t.value.split(":");
		i && a && !r.has(t.value) && Object.values(e.entities).some((t) => {
			if (t.device_id !== n || (t.translation_key || t.entity_id) !== i) return !1;
			let r = e.states[t.entity_id]?.attributes[a];
			return typeof r == "string" && L(r);
		}) && r.set(t.value, t);
	}
	return {
		hasDevicePage: n,
		attributeUrls: [...r.values()]
	};
}
function $t(e, t) {
	let n = (t) => e ? N(e, t) : t;
	return {
		name: "badge",
		selector: { object: {
			label_field: "key",
			fields: {
				key: {
					label: n("sensor"),
					required: !0,
					selector: { select: {
						mode: "dropdown",
						options: t
					} }
				},
				color: {
					label: n("color"),
					selector: { ui_color: {} }
				}
			}
		} }
	};
}
function en(e, t, n) {
	let r = (t) => e ? P(e, t) : t;
	return {
		name: "link",
		selector: { select: {
			mode: "dropdown",
			options: [
				{
					value: "none",
					label: r("link_none")
				},
				...t ? [{
					value: "device",
					label: r("link_device")
				}] : [],
				...n
			]
		} }
	};
}
function tn(e, t, n) {
	return {
		name: t,
		selector: { select: {
			mode: "dropdown",
			options: [
				["none", "action_none"],
				["more-info", "action_more_info"],
				...n?.action === "fire-dom-event" ? [["fire-dom-event", "action_fire_dom_event"]] : []
			].map(([t, n]) => ({
				value: t,
				label: e ? P(e, n) : t
			}))
		} }
	};
}
function nn(e, t) {
	let n = (t) => e ? N(e, t) : t;
	return {
		field: {
			label: n("field"),
			required: !0,
			selector: { select: {
				mode: "dropdown",
				custom_value: !0,
				options: t
			} }
		},
		operator: {
			label: n("operator"),
			selector: { select: {
				mode: "dropdown",
				options: zt.map((e) => ({
					value: e,
					label: e
				}))
			} }
		},
		value: {
			label: n("value"),
			selector: { text: {} }
		}
	};
}
function rn(e, t) {
	return {
		name: e,
		selector: { object: {
			multiple: !0,
			label_field: "field",
			fields: t
		} }
	};
}
function an(e, t) {
	let n = Bt.map((t) => ({
		value: t,
		label: e ? P(e, `state_${t}`) : t
	}));
	return rn("status", {
		...nn(e, t),
		state: {
			label: e ? N(e, "state") : "state",
			required: !0,
			selector: { select: {
				mode: "dropdown",
				options: n
			} }
		}
	});
}
function on(e, t) {
	return rn("filter", nn(e, t));
}
function G(e) {
	if (typeof e == "string") return { key: e };
	let { attribute: t, ...n } = e;
	return t ? {
		...n,
		key: `${e.key}:${t}`
	} : { ...n };
}
function sn(e, t) {
	return Array.isArray(e) ? e.flatMap((e) => {
		if (typeof e != "object" || !e) return [];
		let n = Object.fromEntries(Object.entries(e).filter(([, e]) => e != null && e !== ""));
		return typeof n[t] == "string" ? [n] : [];
	}) : [];
}
var K = class extends j {
	constructor(...e) {
		super(...e), this.fieldListNames = [], this.ruleListNames = [], this.linkNames = [], this.actionNames = [], this.noneNames = [], this.defaultChoices = {}, this.pairs = [], this.onByDefaultNames = [], this.singleFieldNames = [], this.labelNames = {}, this.computeLabel = (e) => this.hass ? N(this.hass, this.labelNames[e.name] ?? e.name) : e.name;
	}
	static {
		this.properties = {
			hass: { attribute: !1 },
			config: { state: !0 }
		};
	}
	setConfig(e) {
		this.config = e;
	}
	finalizeConfig(e) {}
	finalizeFormData(e) {}
	formData() {
		let e = { ...this.config };
		for (let t of this.fieldListNames) {
			let n = e[t];
			if (Array.isArray(n) && n.length > 0) e[t] = n.map(G);
			else {
				let n = this.defaultFields?.(t);
				n?.length && (e[t] = n.map(G));
			}
		}
		for (let t of this.singleFieldNames) {
			let n = e[t];
			(typeof n == "string" || typeof n == "object" && n) && (e[t] = G(n));
		}
		for (let t of this.linkNames) e[t] === !0 ? e[t] = "device" : (e[t] === void 0 || e[t] === !1) && (e[t] = "none");
		for (let t of this.actionNames) {
			let n = e[t];
			e[t] = typeof n?.action == "string" ? n.action : "none";
		}
		for (let t of this.noneNames) e[t] ??= "none";
		for (let [t, n] of Object.entries(this.defaultChoices)) e[t] ??= n;
		for (let t of this.onByDefaultNames) e[t] ??= !0;
		return this.finalizeFormData(e), e;
	}
	valueChanged(e) {
		e.stopPropagation();
		let t = this.config, n = {
			...this.config,
			...e.detail.value
		};
		for (let e of this.fieldListNames) {
			if (!(e in n)) continue;
			let r = sn(n[e], "key"), i = !Array.isArray(t[e]) || t[e].length === 0 ? (this.defaultFields?.(e) ?? []).map(G) : [], a = i.length > 0 && JSON.stringify(r) === JSON.stringify(i);
			r.length > 0 && !a ? n[e] = r : delete n[e];
		}
		for (let e of this.singleFieldNames) {
			if (!(e in n)) continue;
			let [t] = sn([n[e]], "key");
			t ? n[e] = t : delete n[e];
		}
		for (let e of this.linkNames) (n[e] === "none" || n[e] === !1) && delete n[e];
		for (let e of this.noneNames) n[e] === "none" && delete n[e];
		for (let [e, t] of Object.entries(this.defaultChoices)) n[e] === t && delete n[e];
		for (let e of this.actionNames) {
			let r = n[e];
			if (typeof r != "string") continue;
			let i = t[e];
			r === "none" ? delete n[e] : n[e] = i?.action === r ? i : { action: r };
		}
		for (let e of this.ruleListNames) {
			if (!(e in n)) continue;
			let t = sn(n[e], "field");
			t.length > 0 ? n[e] = t : delete n[e];
		}
		this.finalizeConfig(n), this.emitConfig(n);
	}
	emitConfig(e) {
		this.dispatchEvent(new CustomEvent("config-changed", {
			detail: { config: e },
			bubbles: !0,
			composed: !0
		}));
	}
	renderForm(e, t = !1) {
		return T`<ha-form
      ?hidden=${t}
      .hass=${this.hass}
      .data=${this.formData()}
      .schema=${Jt(e, this.pairs)}
      .computeLabel=${this.computeLabel}
      @value-changed=${this.valueChanged}
    ></ha-form>`;
	}
	render() {
		return !this.hass || !this.config ? D : this.renderForm(this.schema());
	}
}, cn = class extends K {
	constructor(...e) {
		super(...e), this.singleFieldNames = ["badge"], this.onByDefaultNames = ["show_title", "expandable"];
	}
	querySensors() {
		let { hass: e } = this;
		return e ? Object.values(e.entities).filter((t) => t.platform === "youtrack" && Array.isArray(e.states[t.entity_id]?.attributes.issues)).map((e) => e.entity_id) : [];
	}
	badgeOptions() {
		let { hass: e, config: t } = this, n = [{
			value: "count",
			label: e ? P(e, "badge_count") : "count"
		}], r = t?.entity ? e?.states[t.entity]?.attributes : void 0;
		for (let [e, t] of Object.entries(r ?? {})) e !== "friendly_name" && e !== "issues" && typeof t == "string" && t.trim() !== "" && n.push({
			value: e,
			label: e.charAt(0).toUpperCase() + e.slice(1)
		});
		return n;
	}
	schema() {
		return [
			{
				name: "entity",
				required: !0,
				selector: { entity: {
					domain: "sensor",
					include_entities: this.querySensors()
				} }
			},
			{
				name: "show_title",
				selector: { boolean: {} }
			},
			...this.config?.show_title === !1 ? [] : [{
				name: "name",
				selector: { text: {} }
			}],
			$t(this.hass, this.badgeOptions()),
			{
				name: "max_items",
				selector: { number: {
					min: 1,
					max: 50,
					mode: "box"
				} }
			},
			{
				name: "expandable",
				selector: { boolean: {} }
			}
		];
	}
}, ln = "hoc-youtrack-issues-card", un = 5;
function q(e) {
	return typeof e == "string" ? e : "";
}
function dn(e) {
	return typeof e == "string" && /^https?:\/\//i.test(e) ? e : void 0;
}
function fn(e) {
	let t = e.issues;
	return Array.isArray(t) ? t.flatMap((e) => {
		if (typeof e != "object" || !e) return [];
		let t = e;
		return typeof t.id == "string" ? [{
			id: t.id,
			summary: q(t.summary),
			state: q(t.state),
			priority: q(t.priority),
			assignee: q(t.assignee),
			url: dn(t.url)
		}] : [];
	}) : [];
}
function pn(e, t, n) {
	let r = e.entities[t]?.device_id, i = r ? e.devices[r] : void 0, a = i?.name_by_user ?? i?.name ?? "", o = q(n.attributes.friendly_name).trim(), s = a && o.startsWith(`${a} `) ? o.slice(a.length + 1) : o;
	return a && s && s !== a ? `${a} · ${s}` : a || s || t;
}
function mn(e, t) {
	let n = e.find((e) => e.url)?.url;
	if (n && typeof t == "string" && t.trim() !== "") try {
		return `${new URL(n).origin}/issues?q=${encodeURIComponent(t)}`;
	} catch {
		return;
	}
}
var hn = {
	tag: ln,
	ctor: class extends F {
		static {
			this.requiredKeys = ["entity"];
		}
		static {
			this.properties = {
				...F.properties,
				showAll: { state: !0 },
				openIssues: { state: !0 }
			};
		}
		constructor() {
			super(), this.showAll = !1, this.openIssues = /* @__PURE__ */ new Set();
		}
		static {
			this.styles = [
				...F.styles,
				Ot,
				o`
      .issues {
        display: flex;
        flex-direction: column;
        margin-top: 10px;
      }
      .issue {
        --p: var(--divider-color);
        border-left: 3px solid var(--p);
        border-radius: 2px;
        padding-left: 10px;
      }
      .issue + .issue {
        margin-top: 2px;
      }
      .issue__row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .issue__id {
        flex: none;
        font-size: ${M};
        font-weight: 500;
        color: var(--secondary-text-color);
        text-decoration: none;
      }
      a.issue__id:hover {
        color: var(--primary-color);
        text-decoration: underline;
      }
      button {
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
        cursor: pointer;
        text-align: left;
      }
      .issue__toggle {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        padding: 6px 4px;
        border-radius: 6px;
        color: var(--primary-text-color);
      }
      .issue__toggle:hover,
      .more:hover {
        background: var(--secondary-background-color);
      }
      .issue__toggle:focus-visible,
      .more:focus-visible {
        outline: 2px solid var(--primary-color);
      }
      .issue__summary {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .issue__chevron {
        flex: none;
        font-size: ${M};
        color: var(--secondary-text-color);
        transition: transform 0.15s;
      }
      .issue--open .issue__chevron {
        transform: rotate(90deg);
      }
      .badge {
        font-size: ${M};
        white-space: nowrap;
      }
      .detail {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 2px 4px 10px;
      }
      .detail__summary {
        color: var(--primary-text-color);
        overflow-wrap: anywhere;
      }
      .detail__meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        font-size: ${M};
        color: var(--secondary-text-color);
      }
      .detail__meta a {
        color: var(--primary-color);
        text-decoration: none;
      }
      .detail__meta a:hover {
        text-decoration: underline;
      }
      .assignee {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        --mdc-icon-size: 16px;
      }
      .footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 12px;
        margin-top: 6px;
        font-size: ${M};
        color: var(--secondary-text-color);
      }
      .more {
        padding: 4px 8px;
        margin-left: -8px;
        border-radius: 6px;
        color: var(--primary-color);
      }
      .more--static {
        padding: 4px 0;
        margin-left: 0;
        color: var(--secondary-text-color);
        cursor: default;
      }
      .footer a {
        color: var(--primary-color);
        text-decoration: none;
      }
      .footer a:hover {
        text-decoration: underline;
      }
    `
			];
		}
		static getStubConfig(e) {
			let t = Object.values(e.entities).find((t) => t.platform === "youtrack" && Array.isArray(e.states[t.entity_id]?.attributes.issues));
			return t ? { entity: t.entity_id } : {};
		}
		static getConfigElement() {
			return document.createElement(`${ln}-editor`);
		}
		toggleIssue(e) {
			let t = new Set(this.openIssues);
			t.delete(e) || t.add(e), this.openIssues = t;
		}
		badge(e) {
			let t = this.config?.badge;
			if (!t) return D;
			let { key: n, color: r } = typeof t == "string" ? {
				key: t,
				color: void 0
			} : t, i = n === "count" ? e.state : e.attributes[n], a = typeof i == "string" || typeof i == "number" ? String(i).trim() : "";
			if (a === "" || a === "unknown" || a === "unavailable") return D;
			let o = r ? U(r) : void 0;
			return T`<span class="badge ${o ? "badge--colored" : ""}" style=${o ? `--c: ${o}` : ""}
      >${a}</span
    >`;
		}
		renderIssue(e) {
			let { hass: t, config: n } = this, r = n?.colors, i = this.openIssues.has(e.id), a = e.state ? T`<span class="badge badge--colored" style="--c: ${Lt(e.state, r)}"
          >${e.state}</span
        >` : D, o = e.url ? T`<a class="issue__id" href=${e.url} target="_blank" rel="noopener noreferrer"
          >${e.id}</a
        >` : T`<span class="issue__id">${e.id}</span>`;
			return T`<div
      class="issue ${i ? "issue--open" : ""}"
      style="--p: ${e.priority ? Rt(e.priority, r) : "var(--divider-color)"}"
    >
      <div class="issue__row">
        ${o}
        <button
          class="issue__toggle"
          aria-expanded=${i ? "true" : "false"}
          @click=${() => this.toggleIssue(e.id)}
        >
          <span class="issue__summary">${e.summary}</span>
          ${a}
          <span class="issue__chevron" aria-hidden="true">▸</span>
        </button>
      </div>
      ${i ? T`<div class="detail">
              <div class="detail__summary">${e.summary}</div>
              <div class="detail__meta">
                ${e.priority ? T`<span
                        class="badge badge--colored"
                        style="--c: ${Rt(e.priority, r) === "var(--divider-color)" ? "var(--secondary-text-color)" : Rt(e.priority, r)}"
                        >${t ? P(t, "priority") : "Priority"}: ${e.priority}</span
                      >` : D}
                ${e.assignee ? T`<span class="assignee"
                        ><ha-icon icon="mdi:account-outline"></ha-icon>${e.assignee}</span
                      >` : D}
                ${e.url ? T`<a href=${e.url} target="_blank" rel="noopener noreferrer"
                        >${t ? P(t, "open_issue") : "Open issue"} ↗</a
                      >` : D}
              </div>
            </div>` : D}
    </div>`;
		}
		renderFooter(e, t, n, r) {
			let { hass: i, config: a } = this;
			if (!i || !a) return D;
			let o = a.expandable !== !1 && e.length > n, s = Math.max(0, t - e.length), c = this.showAll ? s : Math.max(0, t - n);
			if (c === 0 && !(o && this.showAll)) return D;
			let l = P(i, "more"), u = s > 0 ? mn(e, r) : void 0, d = this.showAll ? P(i, "show_less") : `+${c} ${l}`;
			return T`<div class="footer">
      ${o ? T`<button
              class="more"
              aria-expanded=${this.showAll ? "true" : "false"}
              @click=${() => {
				this.showAll = !this.showAll;
			}}
            >
              ${d}
            </button>` : T`<span class="more more--static">+${c} ${l}</span>`}
      ${this.showAll && s > 0 && o ? T`<span>+${s} ${l}</span>` : D}
      ${u ? T`<a href=${u} target="_blank" rel="noopener noreferrer"
              >${P(i, "open_in_youtrack")} ↗</a
            >` : D}
    </div>`;
		}
		renderContent() {
			let { hass: e, config: t } = this;
			if (!e || !t) return T``;
			let n = e.states[t.entity];
			if (!n) return this.renderMessage("entity_not_found", !0);
			if (!Array.isArray(n.attributes.issues)) return this.renderMessage("no_issue_list");
			let r = fn(n.attributes), i = t.max_items ?? un, a = Math.max(I(n.state) ?? 0, r.length), o = this.showAll ? r : r.slice(0, i), s = t.name?.trim() || pn(e, t.entity, n), c = this.badge(n);
			return T`<ha-card>
      ${t.show_title === !1 ? c === D ? D : T`<div class="header header--badge-only">${c}</div>` : T`<div class="header">
              <div class="title"><span class="name">${s}</span></div>
              ${c}
            </div>`}
      ${o.length === 0 ? T`<div class="message">${P(e, "no_issues")}</div>` : T`<div class="issues">${o.map((e) => this.renderIssue(e))}</div>`}
      ${this.renderFooter(r, a, i, n.attributes.query)}
    </ha-card>`;
		}
	},
	editorTag: `${ln}-editor`,
	editorCtor: cn,
	name: "YouTrack issues",
	description: "The issues of a YouTrack query sensor, with coloured states and priorities."
};
// src/core/parts/compact.ts
function gn(e, t) {
	return T`<div class="title">${e}<span class="name">${t}</span></div>`;
}
function _n(e) {
	return T`<div class="inline-fields">${e}</div>`;
}
var vn = o`
  .inline-fields {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 8px;
  }
  .title .dot {
    flex: none;
  }
  .title .name {
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;
// src/core/parts/field-tile.ts
function yn(e, t) {
	return t.icon ? T`<ha-icon icon=${t.icon}></ha-icon>` : t.attribute ? T`<ha-icon icon="mdi:information-outline"></ha-icon>` : T`<ha-state-icon .hass=${e} .stateObj=${t.stateObj}></ha-state-icon>`;
}
function J(e, t, n = "tile", r) {
	let i = T`<span class="field__value"
      >${t.value}${t.unit ? T` <span class="field__unit">${t.unit}</span>` : D}</span
    >${t.trend ? Ie(t.trend) : D}`;
	return T`<div
    class="field field--${n} ${t.tone ? "field--tone" : ""}"
    style="--c: ${t.color}"
    title=${t.label}
  >
    <span class="chip" style=${r ? `--c: ${r}` : D}
      >${yn(e, t)}</span
    >
    ${n === "inline" ? T`<span class="visually-hidden">${t.label}</span
            ><span class="field__text">${i}</span>` : T`<span class="field__text">
            <span class="field__main">${i}</span>
            <span class="field__label">${t.label}</span>
          </span>`}
  </div>`;
}
var bn = o`
  .field {
    --c: var(--primary-color);
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .chip {
    flex: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    color: var(--c);
    background: color-mix(in srgb, var(--c) 16%, transparent);
    --mdc-icon-size: 20px;
  }
  .field__text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .field__main {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }
  .field__value {
    font-size: ${Me};
    font-weight: 500;
    line-height: 1.2;
    color: var(--primary-text-color);
  }
  .field--tone .field__value {
    color: var(--c);
  }
  .field__unit {
    font-size: ${M};
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .field__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: ${M};
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  /* Keeps the hidden label inside the scroll area; without it it can lengthen the page. */
  .field--inline {
    position: relative;
    max-width: 100%;
  }
  .field--inline .field__value {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .field--inline .trend {
    white-space: nowrap;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .field--inline .chip {
    width: 28px;
    height: 28px;
    --mdc-icon-size: 16px;
  }
  .field--row {
    padding: 4px 0;
  }
  .field--row .field__text {
    flex: 1;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .field--row .field__main {
    order: 2;
  }
  .field--row .field__label {
    font-size: ${Me};
  }
`;
// src/core/link.ts
function xn(e, t, n, r) {
	for (let i of [e, t]) {
		let e = Sn(i, n, r);
		if (e) return e;
	}
}
function Sn(e, t, n) {
	if (e === !0 || e === "device") {
		let e = t?.configuration_url;
		return L(e) ? e : void 0;
	}
	if (typeof e != "string") return;
	let r = e.trim();
	if (r.startsWith("https://")) return L(r) ? r : void 0;
	let i = B(r);
	if (!i.attribute) return;
	let a = n[i.key]?.attributes[i.attribute];
	return typeof a == "string" && L(a) ? a : void 0;
}
// src/core/fields-card.ts
function Cn(e) {
	return e === "compact" || e === "list" ? e : "standard";
}
function wn(e) {
	if (e !== void 0 && !(Array.isArray(e) && e.every((e) => typeof e == "string" || typeof e == "object" && !!e && typeof e.key == "string"))) throw Error("`fields` must be a list of sensor keys or objects with a `key`");
}
var Tn = class extends F {
	static {
		this.styles = [
			...F.styles,
			bn,
			Ot,
			vn,
			o`
      ha-card {
        /* Keep the theme's card shadow; the inset line is the status edge. */
        box-shadow:
          var(--ha-card-box-shadow, 0 0 0 0 transparent),
          inset 0 3px 0 var(--hoc-accent, transparent);
        overflow: hidden;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 14px 12px;
        margin-top: 14px;
      }
      .rows {
        margin-top: 8px;
      }
    `
		];
	}
	customStatus(e) {
		let t = this.config?.status;
		return t?.length ? Kt(t, e) : void 0;
	}
	get dotKey() {}
	get statusKeys() {
		return this.dotKey ? [this.dotKey] : [];
	}
	deviceId() {
		return this.config?.device;
	}
	setConfig(e) {
		wn(e.fields), super.setConfig(e);
	}
	renderBadge(e, t) {
		let { hass: n, config: r } = this;
		if (!n || !r?.badge) return D;
		let i = B(r.badge), [a] = St(n, e, [i], t);
		if (!a) return D;
		let o = i.color ? U(i.color) : a.tone ? a.color : void 0;
		return T`<span
      class="badge ${o ? "badge--colored" : ""}"
      style=${o ? `--c: ${o}` : ""}
      title=${a.label}
      >${a.value}${a.unit ? ` ${a.unit}` : ""}</span
    >`;
	}
	renderFields(e, t) {
		let { hass: n } = this;
		return !n || e.length === 0 ? D : t === "compact" ? _n(e.map((e) => J(n, e, "inline"))) : t === "list" ? T`<div class="rows">${e.map((e) => J(n, e, "row"))}</div>` : T`<div class="grid">${e.map((e) => J(n, e, "tile"))}</div>`;
	}
	renderContent() {
		let { hass: e, config: t } = this;
		if (!e || !t) return T``;
		let n = this.deviceId(), r = n ? e.devices[n] : void 0;
		if (!n || !r) return this.renderMessage("device_not_found", !0);
		let i = r.name_by_user ?? r.name ?? n, a = t.name?.trim() || i, o = t.show_status !== !1, s = R(e, n, this.platform), c = Cn(t.layout), l = St(e, s, (t.fields?.length ? t.fields : this.defaultFields(c, s)).map(B), i), u = St(e, s, this.statusKeys.map((e) => ({ key: e })), i), d = o ? this.customStatus(s) : void 0, f = d ? d.color : o ? Ct(u) : void 0, p = d ? d.tone === "failure" : u.some((e) => e.tone === "failure"), m = xn(t.link, t.link_url, r, s), h = this.dotKey ? s[this.dotKey]?.state : void 0, ee = o ? d ? Fe(d.color) : h === void 0 ? D : Pe(h) : D, te = this.renderBadge(s, i);
		return T`<ha-card
      class=${p ? "alert" : ""}
      style=${f ? `--hoc-accent: ${f}` : ""}
    >
      ${t.show_title === !1 ? te === D ? D : T`<div class="header header--badge-only">${te}</div>` : T`<div class="header">
              ${gn(ee, m ? T`<a href=${m} target="_blank" rel="noopener noreferrer"
                      >${a}</a
                    >` : a)}
              ${te}
            </div>`}
      ${this.renderFields(l, c)}
    </ha-card>`;
	}
}, En = "github_pulse", Dn = "youtrack", On = [
	"stars",
	"forks",
	"open_issues",
	"open_pull_requests",
	{
		key: "commits_this_month",
		trend: "commits_vs_last_month"
	},
	"latest_release"
], kn = [
	{
		key: "contributions_this_month",
		trend: "commits_vs_last_month"
	},
	"current_streak",
	"longest_streak",
	"top_language"
], An = [
	"issues_open",
	"issues_overdue",
	"issues_critical_open",
	"issues_created_7d",
	"issues_resolved_7d"
], Y = {
	[En]: {
		platform: En,
		label: "GitHub Pulse",
		columns: [
			"ci_state",
			"stars",
			{
				key: "commits_this_month",
				trend: "commits_vs_last_month"
			},
			"latest_release"
		],
		rowStatus: [{
			field: "commits_this_month",
			operator: ">",
			value: 0,
			state: "success"
		}],
		layouts: {
			compact: ["stars", "latest_release"],
			standard: On,
			list: On
		},
		variant: {
			marker: "contributions_this_month",
			layouts: {
				compact: ["contributions_this_month", "current_streak"],
				standard: kn,
				list: kn
			}
		},
		dotKey: "ci_state"
	},
	[Dn]: {
		platform: Dn,
		label: "YouTrack",
		columns: [
			"issues_open",
			"issues_overdue",
			"issues_critical_open"
		],
		rowStatus: [{
			field: "has_overdue",
			value: "on",
			state: "failure"
		}, {
			field: "has_critical_open",
			value: "on",
			state: "failure"
		}],
		layouts: {
			compact: An,
			standard: An,
			list: An
		},
		statusKeys: ["has_overdue", "has_critical_open"]
	}
};
function X(e, t) {
	for (let n of Object.values(e.entities)) {
		if (n.device_id !== t) continue;
		let e = Y[n.platform];
		if (e) return e;
	}
}
var jn = 6;
function Mn(e, t, n) {
	if (!e) return Object.keys(n).slice(0, jn);
	let r = e.variant;
	return (r && r.marker in n ? r.layouts : e.layouts)[t];
}
function Nn(e, t, n) {
	let r = n.variant?.marker;
	return r ? Object.values(e.entities).some((e) => e.device_id === t && e.platform === n.platform && e.translation_key === r) : !1;
}
function Z(e, t, n) {
	let r = (t) => {
		let n = e.devices[t];
		return n?.name_by_user ?? n?.name ?? t;
	};
	if (Array.isArray(t) && t.length > 0) return [...new Set(t)].filter((t) => t in e.devices).map((e) => ({
		id: e,
		name: r(e)
	}));
	if (!n) return [];
	let i = Y[n];
	return ct(e, n).filter((t) => !i || !Nn(e, t.id, i));
}
function Pn(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of Object.values(e.entities)) n.device_id && e.devices[n.device_id] && t.add(n.platform);
	return [...t].map((e) => ({
		value: e,
		label: Y[e]?.label ?? e
	})).sort((e, t) => e.label.localeCompare(t.label));
}
// src/cards/generic/device/editor.ts
var Fn = class extends K {
	constructor(...e) {
		super(...e), this.fieldListNames = ["fields"], this.singleFieldNames = ["badge"], this.ruleListNames = ["status"], this.linkNames = ["link"], this.onByDefaultNames = ["show_title", "show_status"];
	}
	defaultFields(e) {
		let { hass: t, config: n } = this, r = n?.device;
		if (e !== "fields" || !t || !r) return;
		let i = X(t, r), a = R(t, r, i?.platform);
		return Mn(i, Cn(n.layout), a).filter((e) => B(e).key in a);
	}
	finalizeConfig(e) {
		e.link && delete e.link_url;
	}
	schema() {
		let e = this.config?.device, t = this.hass, n = t && e ? wt(t, e) : [], r = this.config?.show_title !== !1, { hasDevicePage: i, attributeUrls: a } = Qt(t, e ? [e] : []);
		return [
			{
				name: "device",
				required: !0,
				selector: { device: {} }
			},
			Yt(t, [
				"compact",
				"standard",
				"list"
			]),
			{
				name: "show_title",
				selector: { boolean: {} }
			},
			...r ? [{
				name: "name",
				selector: { text: {} }
			}] : [],
			$t(t, n),
			...r ? [en(t, i, a)] : [],
			...r && !this.config?.link ? [{
				name: "link_url",
				selector: { text: { type: "url" } }
			}] : [],
			{
				name: "show_status",
				selector: { boolean: {} }
			},
			...this.config?.show_status === !1 ? [] : [an(t, n)],
			Zt(t, e)
		];
	}
}, In = "hoc-device-card", Ln = {
	tag: In,
	ctor: class extends Tn {
		static {
			this.requiredKeys = ["device"];
		}
		preset() {
			let e = this.config?.device;
			return this.hass && e ? X(this.hass, e) : void 0;
		}
		get platform() {
			return this.preset()?.platform;
		}
		get dotKey() {
			return this.preset()?.dotKey;
		}
		get statusKeys() {
			let e = this.preset();
			return [...e?.dotKey ? [e.dotKey] : [], ...e?.statusKeys ?? []];
		}
		defaultFields(e, t) {
			return Mn(this.preset(), e, t);
		}
		static getStubConfig(e) {
			let t = Object.values(e.entities).find((t) => t.device_id && e.states[t.entity_id]);
			return t?.device_id ? { device: t.device_id } : {};
		}
		static getConfigElement() {
			return document.createElement(`${In}-editor`);
		}
	},
	editorTag: `${In}-editor`,
	editorCtor: Fn,
	name: "Device",
	description: "Any device: choose which sensors and attributes to show, in colour. GitHub Pulse and YouTrack devices come with defaults."
};
function Rn(e, t) {
	return typeof e == "string" ? e.replace(/\{\{\s*(\w+)\s*\}\}/g, (e, n) => t[n] ?? e) : Array.isArray(e) ? e.map((e) => Rn(e, t)) : typeof e == "object" && e ? Object.fromEntries(Object.entries(e).map(([e, n]) => [e, Rn(n, t)])) : e;
}
function zn(e, t, n) {
	let r = e?.entity ?? n;
	return r === void 0 ? Object.values(t).find((e) => e !== void 0)?.entity_id : t[r]?.entity_id;
}
function Q(e, t) {
	return !e || e.action === "none" ? !1 : e.action === "more-info" ? t.entityId !== void 0 : e.action === "fire-dom-event";
}
function Bn(e, t, n) {
	e.dispatchEvent(new CustomEvent(t, {
		detail: n,
		bubbles: !0,
		composed: !0
	}));
}
function Vn(e, t, n) {
	t && Q(t, n) && (t.action === "more-info" ? Bn(e, "hass-more-info", { entityId: n.entityId }) : Bn(e, "ll-custom", Rn(t, {
		entity: n.entityId ?? "",
		device_id: n.deviceId,
		device_name: n.deviceName
	})));
}
var Hn = class {
	constructor(e, t, n = 500) {
		this.onTap = e, this.onHold = t, this.holdMs = n, this.pressed = !1, this.held = !1, this.onPointerDown = () => {
			this.clearTimer(), this.pressed = !0, this.held = !1, this.timer = setTimeout(() => {
				this.timer = void 0, this.held = !0, this.onHold();
			}, this.holdMs);
		}, this.onPointerUp = () => {
			this.clearTimer(), this.pressed = !1;
		}, this.onPointerLeave = () => {
			this.timer !== void 0 && (this.clearTimer(), this.pressed = !1);
		}, this.onPointerCancel = () => {
			this.clearTimer(), this.pressed = !1, this.held = !1;
		}, this.onClick = (e) => {
			this.held ? (this.held = !1, e.preventDefault(), e.stopPropagation()) : this.onTap();
		}, this.onKeyDown = (e) => {
			(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this.onTap());
		}, this.onContextMenu = (e) => {
			(this.pressed || this.held) && e.preventDefault();
		};
	}
	clearTimer() {
		this.timer !== void 0 && clearTimeout(this.timer), this.timer = void 0;
	}
}, Un = [
	"none",
	"number",
	"text",
	"date"
], Wn = {
	none: [
		"decimals",
		"grouping",
		"unit",
		"style"
	],
	number: [
		"decimals",
		"grouping",
		"abbreviate",
		"unit"
	],
	text: ["unit"],
	date: ["style"]
}, Gn = [
	"decimals",
	"abbreviate",
	"grouping",
	"unit",
	"style"
], Kn = [
	"name",
	"icon",
	"color",
	"title_color",
	"align"
], qn = ["tap_action", "hold_action"], Jn = [
	["default", "action_default"],
	["none", "action_none"],
	["more-info", "action_more_info"],
	["fire-dom-event", "action_fire_dom_event"]
], Yn = (e) => typeof e == "object" && !!e && !Array.isArray(e), Xn = (e) => e == null || e === "", Zn = (e) => Un.find((t) => t === e) ?? "none";
function $(e, t, n) {
	Xn(n) ? delete e[t] : e[t] = n;
}
function Qn(e) {
	return new Intl.NumberFormat(e).formatToParts(1e6).find((e) => e.type === "group")?.value ?? "";
}
function $n(e, t, n) {
	return e === !0 ? Qn(n) : e === !1 ? "" : e ?? (t === "number" ? "'" : void 0);
}
function er(e, t) {
	return e === void 0 ? t === "date" ? "short" : t === "none" ? "none" : void 0 : e;
}
function tr(e, t) {
	let n = typeof e == "string" ? { key: e } : e ?? {}, r = Yn(n.format) ? n.format : {}, i = Zn(r.type), a = {
		key: n.attribute ? `${n.key}:${n.attribute}` : n.key,
		format_type: i,
		format_decimals: r.decimals,
		format_abbreviate: r.abbreviate === !0,
		format_grouping: $n(r.grouping, i, t),
		format_unit: r.unit,
		format_style: er(r.style, i)
	};
	for (let e of Kn) a[e] = n[e];
	for (let e of qn) {
		let t = n[e];
		a[e] = Yn(t) && typeof t.action == "string" ? t.action : "default";
	}
	return a;
}
function nr(e, t, n) {
	let r = Yn(t) ? { ...t } : {}, i = Zn(e.format_type);
	i === "none" ? delete r.type : r.type = i;
	for (let t of Gn) {
		if (!n(`format_${t}`)) continue;
		let a = e[`format_${t}`];
		t === "abbreviate" ? $(r, t, a === !0 || void 0) : t === "style" ? $(r, t, a === "none" ? void 0 : a) : t === "grouping" && i === "number" ? r[t] = a ?? "" : $(r, t, a);
	}
	if (n("format_type")) for (let e of Gn) Wn[i].includes(e) || delete r[e];
	return r;
}
function rr(e, t, n) {
	let r = tr(t, n), i = (t) => {
		let n = t === "format_type" ? Zn(e[t]) : e[t];
		return n !== r[t] && !(Xn(n) && Xn(r[t]));
	};
	if (!Object.keys(r).some(i)) return t;
	let a = typeof t == "string" ? { key: t } : { ...t };
	i("key") && (a.key = e.key, delete a.attribute);
	for (let t of Kn) i(t) && $(a, t, e[t]);
	for (let t of qn) {
		if (!i(t)) continue;
		let n = e[t];
		$(a, t, Xn(n) || n === "default" ? void 0 : { action: n });
	}
	if (Object.keys(r).some((e) => e.startsWith("format_") && i(e))) {
		let t = nr(e, a.format, i);
		$(a, "format", Object.keys(t).length > 0 ? t : void 0);
	}
	return a;
}
function ir(e, t, n) {
	if (typeof e.key == "string" && e.key !== "") return rr(e, t, n);
}
function ar(e, t, n, r) {
	return {
		name: t,
		type: "expandable",
		flatten: !0,
		expanded: n,
		title: e ? N(e, t) : t,
		schema: r
	};
}
function or(e, t, n) {
	let r = Zn(t.format_type), i = r === "none" ? n : r;
	if (i === "date") return [W(e, "format_style", r === "none" ? ["none", ...Je] : [...Je], "format_style")];
	let a = {
		name: "format_unit",
		selector: { text: {} }
	};
	if (i !== "number") return [a];
	let o = r === "number", s = o && t.format_abbreviate === !0;
	return [
		{
			name: "format_decimals",
			selector: { number: {
				min: 0,
				max: 10,
				step: 1,
				mode: "box"
			} }
		},
		...o ? [{
			name: "format_abbreviate",
			selector: { boolean: {} }
		}] : [],
		...s ? [] : [{
			name: "format_grouping",
			selector: { text: {} }
		}],
		a
	];
}
function sr(e, t, n, r) {
	let i = { select: {
		mode: "dropdown",
		options: Jn.map(([t, n]) => ({
			value: t,
			label: e ? P(e, n) : t
		}))
	} };
	return [
		ar(e, "section_general", !0, [{
			name: "key",
			required: !0,
			selector: { select: {
				mode: "dropdown",
				custom_value: !0,
				options: t
			} }
		}, {
			name: "name",
			selector: { text: {} }
		}]),
		ar(e, "section_appearance", !1, [
			{
				name: "icon",
				selector: { icon: {} }
			},
			{
				name: "color",
				selector: { ui_color: {} }
			},
			{
				name: "title_color",
				selector: { ui_color: {} }
			},
			W(e, "align", [
				"left",
				"center",
				"right"
			], "align")
		]),
		ar(e, "section_format", !0, [W(e, "format_type", Un, "format_type"), ...or(e, n, r)]),
		ar(e, "section_behaviour", !1, qn.map((e) => ({
			name: e,
			selector: i
		})))
	];
}
// src/cards/generic/devices/columns.ts
var cr = class extends j {
	static {
		this.properties = {
			hass: { attribute: !1 },
			columns: { attribute: !1 },
			options: { attribute: !1 },
			deviceIds: { attribute: !1 },
			editing: { state: !0 },
			draft: { state: !0 }
		};
	}
	static {
		this.styles = o`
    :host {
      display: block;
      margin: 24px 0;
    }
    .heading {
      font-weight: 500;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0;
    }
    .column {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .handle {
      cursor: grab;
      color: var(--secondary-text-color);
    }
    .label {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `;
	}
	constructor() {
		super(), this.computeLabel = (e) => {
			let t = e.name === "key" ? "sensor" : e.name;
			return this.hass ? N(this.hass, t) : t;
		}, this.computeHelper = (e) => {
			let { hass: t } = this;
			if (!t || e.name !== "format_type") return;
			let n = this.formData();
			if (n.format_type === "none") return P(t, `format_detected_${this.detected(n) ?? "unknown"}`);
		}, this.columns = [], this.options = [], this.deviceIds = [];
	}
	willUpdate(e) {
		if (!e.has("columns") || typeof this.editing != "number") return;
		if (this.editing >= this.columns.length) {
			this.show(void 0);
			return;
		}
		let t = e.get("columns")?.[this.editing];
		JSON.stringify(t) !== JSON.stringify(this.columns[this.editing]) && (this.draft = void 0);
	}
	emit(e, t) {
		this.dispatchEvent(new CustomEvent(e, { detail: t }));
	}
	show(e) {
		this.editing = e, this.draft = void 0, this.emit("column-view", { open: e !== void 0 });
	}
	store(e) {
		this.columns = e, this.emit("columns-changed", { columns: e });
	}
	move(e) {
		e.stopPropagation();
		let { oldIndex: t, newIndex: n } = e.detail, r = [...this.columns];
		r.splice(n, 0, ...r.splice(t, 1)), this.store(r);
	}
	deleteColumn(e) {
		this.store(this.columns.filter((t, n) => n !== e));
	}
	openColumn() {
		return this.draft ? this.draft : typeof this.editing == "number" ? this.columns[this.editing] : void 0;
	}
	formData() {
		return tr(this.openColumn(), this.hass?.locale.language ?? "en");
	}
	valueChanged(e) {
		e.stopPropagation();
		let { hass: t, editing: n } = this;
		if (!t || n === void 0) return;
		let r = e.detail.value, i = this.openColumn(), a = ir(r, i, t.locale.language);
		if (a === void 0) {
			this.draft = rr(r, i, t.locale.language);
			return;
		}
		if (a === i) return;
		let o = n === "new" ? this.columns.length : n, s = [...this.columns];
		s[o] = a, this.editing = o, this.draft = void 0, this.store(s);
	}
	detected(e) {
		let { hass: t } = this, n = e.key;
		if (!t || typeof n != "string" || n === "") return;
		let { key: r, attribute: i } = B(n);
		return Dt(t, this.deviceIds, r, i);
	}
	label(e) {
		let { name: t, key: n } = tr(e, this.hass?.locale.language ?? "en");
		return typeof t == "string" && t !== "" ? t : this.options.find((e) => e.value === n)?.label ?? (typeof n == "string" ? n : "");
	}
	iconButton(e, t, n, r) {
		let i = P(e, `column_${t}`);
		return T`<ha-icon-button data-action=${t} title=${i} .label=${i} @click=${r}>
      <ha-icon icon=${n}></ha-icon>
    </ha-icon-button>`;
	}
	renderList(e) {
		return T`<div class="heading">${N(e, "columns")}</div>
      <ha-sortable draggable-selector=".column" handle-selector=".handle" @item-moved=${this.move}>
        <div class="list">
          ${this.columns.map((t, n) => T`<div class="column">
                <div class="handle"><ha-icon icon="mdi:drag"></ha-icon></div>
                <span class="label">${this.label(t)}</span>
                ${this.iconButton(e, "edit", "mdi:pencil", () => this.show(n))}
                ${this.iconButton(e, "delete", "mdi:delete", () => this.deleteColumn(n))}
              </div>`)}
        </div>
      </ha-sortable>
      <ha-button data-action="add" @click=${() => this.show("new")}>
        ${P(e, "column_add")}
      </ha-button>`;
	}
	renderColumn(e) {
		let t = this.formData();
		return T`<div class="header">
        ${this.iconButton(e, "back", "mdi:arrow-left", () => this.show(void 0))}
        <span class="heading">${P(e, "column_title")}</span>
      </div>
      <ha-form
        .hass=${e}
        .data=${t}
        .schema=${sr(e, this.options, t, this.detected(t))}
        .computeLabel=${this.computeLabel}
        .computeHelper=${this.computeHelper}
        @value-changed=${this.valueChanged}
      ></ha-form>`;
	}
	render() {
		let { hass: e } = this;
		return e ? this.editing === void 0 ? this.renderList(e) : this.renderColumn(e) : D;
	}
}, lr = "hoc-columns-editor";
customElements.get(lr) || customElements.define(lr, cr);
// src/cards/generic/devices/editor.ts
var ur = [], dr = class extends K {
	constructor(...e) {
		super(...e), this.ruleListNames = ["status", "filter"], this.linkNames = ["link"], this.actionNames = ["tap_action", "hold_action"], this.pairs = [
			["name", "device_title"],
			["sort_by", "sort_order"],
			["link", "shorten_names"],
			["tap_action", "hold_action"]
		], this.labelNames = { name: "title" }, this.noneNames = ["platform"], this.defaultChoices = { layout: "auto" };
	}
	static {
		this.properties = {
			...K.properties,
			chosenSelection: { state: !0 },
			columnOpen: { state: !0 }
		};
	}
	static {
		this.styles = o`
    ha-form[hidden] {
      display: none;
    }
  `;
	}
	valueChanged(e) {
		let { devices: t } = e.detail.value;
		Array.isArray(t) && (e.detail.value = {
			...e.detail.value,
			devices: [...new Set(t)]
		}), super.valueChanged(e);
	}
	selection() {
		return this.config?.devices?.length ? "devices" : this.config?.filter?.length ? "filter" : this.chosenSelection ?? "devices";
	}
	finalizeFormData(e) {
		e.selection = this.selection(), e.filter_match ??= "all";
	}
	finalizeConfig(e) {
		let t = e.selection;
		delete e.selection;
		let n = t !== void 0 && t !== this.selection();
		t && (this.chosenSelection = t), n && t === "filter" && delete e.devices;
		let r = !e.platform || n && t === "devices";
		r && delete e.filter, (r || e.filter_match === "all") && delete e.filter_match;
	}
	deviceIds() {
		let { hass: e, config: t } = this;
		return !e || !t ? [] : Z(e, t.devices, t.platform).map((e) => e.id);
	}
	columnOptions(e) {
		let { hass: t } = this;
		if (!t) return [];
		let n = /* @__PURE__ */ new Map();
		for (let r of e) for (let e of wt(t, r)) n.set(e.value, e);
		return [...n.values()];
	}
	selectionSchema(e) {
		let { hass: t, config: n } = this, r = n?.platform, i = {
			name: "devices",
			selector: { device: {
				multiple: !0,
				...r ? { integration: r } : {}
			} }
		};
		if (!r) return [i];
		let a = W(t, "selection", ["devices", "filter"], "selection");
		return this.selection() === "devices" ? [a, i] : [
			a,
			on(t, e),
			W(t, "filter_match", ["all", "any"], "filter_match")
		];
	}
	columnsChanged(e) {
		let t = { ...this.config }, { columns: n } = e.detail;
		n.length > 0 ? t.columns = n : delete t.columns, this.emitConfig(t);
	}
	schema(e = this.columnOptions(this.deviceIds())) {
		let { hass: t } = this, n = t ? Pn(t) : [], r = [{
			value: "none",
			label: t ? P(t, "platform_none") : "none"
		}, ...n];
		return [
			{
				name: "name",
				selector: { text: {} }
			},
			{
				name: "device_title",
				selector: { text: {} }
			},
			W(t, "titles", [
				"text",
				"icon",
				"icon_text"
			], "column_titles"),
			{
				name: "platform",
				selector: { select: {
					mode: "dropdown",
					options: r
				} }
			},
			...this.selectionSchema(e)
		];
	}
	schemaAfterColumns(e, t) {
		let { hass: n, config: r } = this, { hasDevicePage: i, attributeUrls: a } = Qt(n, e), o = !!n && Z(n, r?.devices, r?.platform).some((e) => e.name.includes("/"));
		return [
			{
				name: "sort_by",
				selector: { select: {
					mode: "dropdown",
					custom_value: !0,
					options: [{
						value: "name",
						label: n ? N(n, "name") : "Name"
					}, ...t]
				} }
			},
			W(n, "order", ["asc", "desc"], "sort_order"),
			en(n, i, a),
			...o || r?.shorten_names ? [{
				name: "shorten_names",
				selector: { boolean: {} }
			}] : [],
			tn(n, "tap_action", r?.tap_action),
			tn(n, "hold_action", r?.hold_action),
			{
				name: "show_status",
				selector: { boolean: {} }
			},
			...r?.show_status ? [an(n, t)] : [],
			Yt(n, [
				"auto",
				"table",
				"stacked"
			]),
			{
				name: "max_height",
				selector: { number: {
					min: 100,
					max: 2e3,
					mode: "box"
				} }
			}
		];
	}
	render() {
		let { hass: e, config: t } = this;
		if (!e || !t) return D;
		let n = this.deviceIds(), r = this.columnOptions(n), i = this.columnOpen === !0;
		return T`${this.renderForm(this.schema(r), i)}
      <hoc-columns-editor
        .hass=${e}
        .columns=${Array.isArray(t.columns) ? t.columns : ur}
        .options=${r}
        .deviceIds=${n}
        @columns-changed=${this.columnsChanged}
        @column-view=${(e) => {
			this.columnOpen = e.detail.open;
		}}
      ></hoc-columns-editor>
      ${this.renderForm(this.schemaAfterColumns(n, r), i)}`;
	}
}, fr = {
	stacked: !1,
	neededWidth: 0
};
function pr(e, t) {
	return t.offsetWidth === 0 ? e : e.stacked ? t.offsetWidth >= e.neededWidth ? fr : e : t.scrollWidth <= t.clientWidth ? e : {
		stacked: !0,
		neededWidth: t.scrollWidth + (t.offsetWidth - t.clientWidth)
	};
}
// src/cards/generic/devices/stacked.ts
function mr(e) {
	return T`<ul class="stack">
    ${e.map((e) => T`<li class="stack__row">
          ${gn(e.dot, e.name)}${e.items.length ? _n(e.items) : D}
        </li>`)}
  </ul>`;
}
var hr = o`
  .stack {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .stack__row {
    padding: 10px 0;
  }
  /* The first name sits where the device card has it; below a card title it keeps some distance. */
  .stack__row:first-child {
    padding-top: 0;
  }
  .header + .scroll .stack__row:first-child {
    padding-top: 4px;
  }
  .stack__row:last-child {
    padding-bottom: 0;
  }
  .stack__row + .stack__row {
    border-top: 1px solid var(--divider-color);
  }
  /* A value with a tap or hold action is wrapped; the wrapper takes its place in the line. */
  .stack .cell-action {
    display: flex;
    min-width: 0;
    max-width: 100%;
  }
  /* Blocks reach the edges of the scroll area, which would cut off an outline drawn outside. */
  .stack .cell-action:focus-visible,
  .stack .action:focus-visible,
  .stack a:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
`, gr = "hoc-devices-card", _r = 4, vr = { days_since_last_commit: "mdi:calendar-clock" }, yr = {
	deviceId: "",
	deviceName: ""
};
function br(e) {
	return e.tap_action ?? { action: "more-info" };
}
function xr(e, t) {
	return {
		entityId: zn(e, t.entities, t.defaultKey),
		deviceId: t.deviceId,
		deviceName: t.deviceName
	};
}
function Sr(e) {
	return e.devices?.length || !e.platform || !Array.isArray(e.filter) ? [] : e.filter.filter((e) => typeof e?.field == "string");
}
function Cr(e, t) {
	if (e.align) return e.align;
	if (e.format?.type === "text" || e.key === "ci_state" && !e.attribute) return "left";
	let n = t.flatMap((t) => t.views.get(V(e)) ?? []);
	return n.length > 0 && n.every((e) => typeof e.raw == "number") ? "right" : "left";
}
function wr(e, t) {
	return t === "name" ? e.name : e.views.get(t)?.raw ?? null;
}
function Tr(e, t, n, r) {
	let i = wr(e, n), a = wr(t, n);
	if (i === null && a === null) return e.name.localeCompare(t.name);
	if (i === null) return 1;
	if (a === null) return -1;
	let o;
	return o = typeof i == "number" && typeof a == "number" ? i - a : typeof i == "number" ? -1 : typeof a == "number" ? 1 : i.localeCompare(a), o === 0 ? e.name.localeCompare(t.name) : o * r;
}
// src/registry.ts
var Er = [
	{
		tag: gr,
		ctor: class extends F {
			constructor(...e) {
				super(...e), this.layoutState = fr, this.targets = /* @__PURE__ */ new Map(), this.trackers = /* @__PURE__ */ new Map(), this.cellTrackers = /* @__PURE__ */ new Map(), this.cellSpecs = /* @__PURE__ */ new Map();
			}
			static {
				this.styles = [
					...F.styles,
					Ot,
					bn,
					vn,
					hr,
					o`
      ha-card {
        overflow: hidden;
      }
      .header {
        margin-bottom: 4px;
      }
      .scroll {
        overflow: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th {
        position: sticky;
        top: 0;
        background: var(--ha-card-background, var(--card-background-color));
        text-align: left;
        font-weight: 500;
        font-size: ${M};
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
      }
      th,
      td {
        padding: 8px 12px 8px 0;
      }
      tbody tr + tr td {
        border-top: 1px solid var(--divider-color);
      }
      td.name {
        font-weight: 500;
        color: var(--secondary-text-color);
      }
      .name__content {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .name__text a {
        color: inherit;
        text-decoration: none;
      }
      .name__text a:hover {
        text-decoration: underline;
      }
      .action {
        cursor: pointer;
        user-select: none;
        -webkit-touch-callout: none;
      }
      .action:hover,
      .cell-action:hover {
        text-decoration: underline;
      }
      .cell-action {
        cursor: pointer;
      }
      .cell-action--holdable {
        user-select: none;
        -webkit-touch-callout: none;
      }
      .cell-action--hold {
        cursor: default;
      }
      .cell-action--hold:hover {
        text-decoration: none;
      }
      .action:focus-visible,
      .cell-action:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
      }
      .name__content .dot {
        flex: none;
      }
      .cell {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-weight: 500;
        color: var(--primary-text-color);
      }
      .cell--tone {
        color: var(--c);
      }
      .cell__unit {
        font-size: ${M};
        font-weight: 400;
        color: var(--secondary-text-color);
      }
    `
				];
			}
			static {
				this.properties = {
					...F.properties,
					layoutState: { state: !0 }
				};
			}
			static getConfigElement() {
				return document.createElement(`${gr}-editor`);
			}
			static getStubConfig(e) {
				let t = Object.keys(Y).find((t) => Object.values(e.entities).some((e) => e.platform === t && e.device_id)) ?? Pn(e)[0]?.value;
				return t ? { platform: t } : {};
			}
			setConfig(e) {
				super.setConfig(e), this.layoutState = fr;
			}
			connectedCallback() {
				super.connectedCallback(), this.requestUpdate();
			}
			disconnectedCallback() {
				super.disconnectedCallback(), this.resizeObserver?.disconnect(), this.observed = void 0;
			}
			updated() {
				this.observeContent(), this.measure();
			}
			get isAutoLayout() {
				return (this.config?.layout ?? "auto") === "auto";
			}
			get isStacked() {
				return this.config?.layout === "stacked" || this.isAutoLayout && this.layoutState.stacked;
			}
			observeContent() {
				if (typeof ResizeObserver > "u") return;
				let e = this.renderRoot.querySelector(".scroll") ?? void 0;
				e !== this.observed && (this.resizeObserver?.disconnect(), this.observed = e, e && (this.resizeObserver ??= new ResizeObserver(() => requestAnimationFrame(() => this.measure())), this.resizeObserver.observe(e)));
			}
			measure() {
				if (!this.isAutoLayout || typeof ResizeObserver > "u") return;
				let e = this.renderRoot.querySelector(".scroll");
				e && (this.layoutState = pr(this.layoutState, e));
			}
			run(e, t) {
				let n = this.targets.get(e);
				n && Vn(this, t, xr(t, n));
			}
			tracker(e) {
				let t = this.trackers.get(e);
				return t || (t = new Hn(() => this.run(e, this.config?.tap_action), () => this.run(e, this.config?.hold_action)), this.trackers.set(e, t)), t;
			}
			cellContext(e, t, n) {
				let r = this.targets.get(e);
				return r ? xr(n, {
					...r,
					defaultKey: t.key
				}) : void 0;
			}
			cellTracker(e, t) {
				let n = `${e}\u0000${V(t)}`;
				this.cellSpecs.set(n, t);
				let r = this.cellTrackers.get(n);
				if (!r) {
					let t = (t) => {
						let r = this.cellSpecs.get(n);
						if (!r) return;
						let i = t(r), a = this.cellContext(e, r, i);
						a && Vn(this, i, a);
					};
					r = new Hn(() => t(br), () => t((e) => e.hold_action)), this.cellTrackers.set(n, r);
				}
				return r;
			}
			gesture(e, t, n, r) {
				return T`<span
      class=${n ? t.tap : t.hold}
      role=${n ? "button" : D}
      tabindex=${n ? "0" : D}
      @pointerdown=${e.onPointerDown}
      @pointerup=${e.onPointerUp}
      @pointerleave=${e.onPointerLeave}
      @pointercancel=${e.onPointerCancel}
      @click=${e.onClick}
      @keydown=${n ? e.onKeyDown : D}
      @contextmenu=${e.onContextMenu}
      >${r}</span
    >`;
			}
			renderName(e) {
				let t = e.url ? T`<a href=${e.url} target="_blank" rel="noopener noreferrer">${e.name}</a>` : e.name;
				if (!e.tapActive && !e.holdActive) return t;
				let n = this.tracker(e.id);
				return this.gesture(n, {
					tap: "action",
					hold: "action action--hold"
				}, e.tapActive, t);
			}
			wrapCell(e, t, n) {
				let r = br(t), i = Q(r, this.cellContext(e, t, r) ?? yr), a = Q(t.hold_action, this.cellContext(e, t, t.hold_action) ?? yr);
				return !i && !a ? n : this.gesture(this.cellTracker(e, t), {
					tap: a ? "cell-action cell-action--holdable" : "cell-action",
					hold: "cell-action cell-action--holdable cell-action--hold"
				}, i, n);
			}
			rows(e) {
				let { hass: t, config: n } = this;
				if (!t || !n) return [];
				let r = Sr(n);
				return Z(t, n.devices, n.platform).map((e) => {
					let n = X(t, e.id);
					return {
						device: e,
						preset: n,
						entities: R(t, e.id, n?.platform)
					};
				}).filter(({ entities: e }) => qt(r, n.filter_match, e)).map(({ device: r, preset: i, entities: a }) => {
					let o = St(t, a, e, r.name), s = Kt(n.status?.length ? n.status : i?.rowStatus ?? [], a), c = {
						entities: a,
						defaultKey: e[0]?.key,
						deviceId: r.id,
						deviceName: r.name
					}, l = Q(n.tap_action, xr(n.tap_action, c)), u = Q(n.hold_action, xr(n.hold_action, c));
					return this.targets.set(r.id, c), {
						id: r.id,
						url: l ? void 0 : xn(n.link, void 0, t.devices[r.id], a),
						tapActive: l,
						holdActive: u,
						statusColor: s.color,
						name: n.shorten_names === !0 ? r.name.split("/").pop() ?? r.name : r.name,
						views: new Map(o.map((e) => [e.id, e]))
					};
				});
			}
			columnSpecs() {
				let { hass: e, config: t } = this;
				if (!e || !t) return [];
				if (t.columns?.length) return t.columns.map(B);
				let n = Z(e, t.devices, t.platform)[0], r = (t.platform ? Y[t.platform] : void 0) ?? (n ? X(e, n.id) : void 0);
				return r ? r.columns.map(B) : n ? Object.keys(R(e, n.id)).slice(0, _r).map((e) => ({ key: e })) : [];
			}
			cellContent(e, t, n) {
				if (!t) return "—";
				if (n.key === "ci_state" && !n.attribute) return this.wrapCell(e, n, Pe(t.stateObj.state));
				let r = T`<span
      class="cell ${t.tone || n.color ? "cell--tone" : ""}"
      style="--c: ${t.color}"
      >${t.value}${t.unit ? T`<span class="cell__unit">${t.unit}</span>` : D}${t.trend ? Ie(t.trend) : D}</span
    >`;
				return this.wrapCell(e, n, r);
			}
			stackedItem(e, t, n, r) {
				let { hass: i } = this;
				if (!i) return T``;
				let a = n.icon ?? (t.attribute ? void 0 : vr[t.key]), o = {
					...n,
					label: r.title,
					...a ? { icon: a } : {}
				};
				return this.wrapCell(e, t, J(i, o, "inline", r.color));
			}
			renderStackedList(e, t, n) {
				return mr(e.map((e) => ({
					dot: this.statusMark(e),
					name: this.renderName(e),
					items: t.flatMap((t, r) => {
						let i = e.views.get(V(t)), a = n[r];
						return i && a ? [this.stackedItem(e.id, t, i, a)] : [];
					})
				})));
			}
			statusMark(e) {
				return this.config?.show_status ? Fe(e.statusColor) : D;
			}
			nameContent(e) {
				return T`<span class="name__content"
      >${this.statusMark(e)}<span class="name__text">${this.renderName(e)}</span></span
    >`;
			}
			renderTable(e, t, n, r) {
				let { hass: i, config: a } = this;
				if (!i || !a) return T``;
				let o = t.map((t) => Cr(t, e));
				return T`<table>
      <thead>
        <tr>
          <th>${a.device_title?.trim() || P(i, "device")}</th>
          ${n.map((e, t) => T`<th
                title=${e.title}
                style=${[`text-align: ${o[t] ?? "left"}`, e.color ? `color: ${e.color}` : ""].filter(Boolean).join("; ")}
              >
                ${r === "text" ? D : e.icon}${r === "icon" ? D : e.title}
              </th>`)}
        </tr>
      </thead>
      <tbody>
        ${e.map((e) => T`<tr>
              <td class="name">${this.nameContent(e)}</td>
              ${t.map((t, n) => T`<td style="text-align: ${o[n] ?? "left"}">
                    ${this.cellContent(e.id, e.views.get(V(t)), t)}
                  </td>`)}
            </tr>`)}
      </tbody>
    </table>`;
			}
			renderContent() {
				let { hass: e, config: t } = this;
				if (!e || !t) return T``;
				let n = this.columnSpecs(), r = t.sort_by ?? "name", i = t.sort_order === "desc" ? -1 : 1, a = this.rows(n).sort((e, t) => Tr(e, t, r, i));
				if (a.length === 0) return Z(e, t.devices, t.platform).length > 0 ? this.renderMessage("no_matching_devices") : this.renderMessage(t.devices?.length || t.platform ? "no_devices" : "choose_devices");
				let o = t.column_titles ?? "text", s = n.map((t) => {
					let n = V(t), r = a.map((e) => e.views.get(n)).find((e) => e !== void 0);
					return {
						title: t.name ?? r?.entityLabel ?? H(t.key),
						icon: r ? yn(e, t.icon ? {
							...r,
							icon: t.icon
						} : r) : D,
						color: t.title_color ? U(t.title_color) : void 0
					};
				}), c = t.name?.trim();
				return T`<ha-card>
      ${c ? T`<div class="header">
              <div class="title"><span class="name">${c}</span></div>
            </div>` : D}
      <div class="scroll" style="max-height: ${t.max_height ?? 400}px">
        ${this.isStacked ? this.renderStackedList(a, n, s) : this.renderTable(a, n, s, o)}
      </div>
    </ha-card>`;
			}
		},
		editorTag: `${gr}-editor`,
		editorCtor: dr,
		name: "Devices",
		description: "Several devices as a sortable table with selectable columns. GitHub Pulse and YouTrack come with defaults."
	},
	hn,
	Ln
];
function Dr(e, t) {
	customElements.get(e) || customElements.define(e, t);
}
function Or(e = Er) {
	window.customCards ??= [];
	for (let t of e) Dr(t.tag, t.ctor), t.editorTag && t.editorCtor && Dr(t.editorTag, t.editorCtor), window.customCards.some((e) => e.type === t.tag) || window.customCards.push({
		type: t.tag,
		name: t.name,
		description: t.description,
		preview: t.preview ?? !0
	});
}
// src/index.ts
Or();
export { Or as registerCards };
