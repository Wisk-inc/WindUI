/* foxfire character chat. Includes Preact (MIT), htm (Apache-2.0) and Lucide icons (ISC); see static/vendor/LICENSES.txt. */
var ft,F,_a,Nn,Me,fa,ya,ka,Rt,pt,Qe,wa,Ht,It,Dt,On,ht={},mt=[],Un=/acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i,vt=Array.isArray;function ye(e,t){for(var a in t)e[a]=t[a];return e}function Nt(e){e&&e.parentNode&&e.parentNode.removeChild(e)}function Ot(e,t,a){var n,i,s,r={};for(s in t)s=="key"?n=t[s]:s=="ref"?i=t[s]:r[s]=t[s];if(arguments.length>2&&(r.children=arguments.length>3?ft.call(arguments,2):a),typeof e=="function"&&e.defaultProps!=null)for(s in e.defaultProps)r[s]===void 0&&(r[s]=e.defaultProps[s]);return ut(e,r,n,i,null)}function ut(e,t,a,n,i){var s={type:e,props:t,key:a,ref:n,__k:null,__:null,__b:0,__e:null,__c:null,constructor:void 0,__v:i??++_a,__i:-1,__u:0};return i==null&&F.vnode!=null&&F.vnode(s),s}function Xe(e){return e.children}function Pe(e,t){this.props=e,this.context=t}function Ae(e,t){if(t==null)return e.__?Ae(e.__,e.__i+1):null;for(var a;t<e.__k.length;t++)if((a=e.__k[t])!=null&&a.__e!=null)return a.__e;return typeof e.type=="function"?Ae(e):null}function Bn(e){if(e.__P&&e.__d){var t=e.__v,a=t.__e,n=[],i=[],s=ye({},t);s.__v=t.__v+1,F.vnode&&F.vnode(s),Ut(e.__P,s,t,e.__n,e.__P.namespaceURI,32&t.__u?[a]:null,n,a??Ae(t),!!(32&t.__u),i),s.__v=t.__v,s.__.__k[s.__i]=s,Ta(n,s,i),t.__e=t.__=null,s.__e!=a&&Ca(s)}}function Ca(e){if((e=e.__)!=null&&e.__c!=null)return e.__e=e.__c.base=null,e.__k.some(function(t){if(t!=null&&t.__e!=null)return e.__e=e.__c.base=t.__e}),Ca(e)}function va(e){(!e.__d&&(e.__d=!0)&&Me.push(e)&&!$t.__r++||fa!=F.debounceRendering)&&((fa=F.debounceRendering)||ya)($t)}function $t(){try{for(var e,t=1;Me.length;)Me.length>t&&Me.sort(ka),e=Me.shift(),t=Me.length,Bn(e)}finally{Me.length=$t.__r=0}}function Ma(e,t,a,n,i,s,r,l,u,c,p){var h,d,m,g,v,k,T=n&&n.__k||mt,x=t.length;for(u=qn(a,t,T,u,x),h=0;h<x;h++)(m=a.__k[h])!=null&&(d=m.__i!=-1&&T[m.__i]||ht,m.__i=h,k=Ut(e,m,d,i,s,r,l,u,c,p),g=m.__e,m.ref&&d.ref!=m.ref&&(d.ref&&Bt(d.ref,null,m),p.push(m.ref,m.__c||g,m)),v==null&&g!=null&&(v=g),4&m.__u?(u=xa(m,u,e),d.__e&&(d.__e=null)):typeof m.type=="function"&&k!==void 0?u=k:g&&(u=g.nextSibling),m.__u&=-7);return a.__e=v,u}function qn(e,t,a,n,i){var s,r,l,u,c,p=a.length,h=p,d=0;for(e.__k=new Array(i),s=0;s<i;s++)(r=t[s])!=null&&typeof r!="boolean"&&typeof r!="function"?(typeof r=="string"||typeof r=="number"||typeof r=="bigint"||r.constructor==String?r=e.__k[s]=ut(null,r,null,null,null):vt(r)?r=e.__k[s]=ut(Xe,{children:r},null,null,null):r.constructor===void 0&&r.__b>0?r=e.__k[s]=ut(r.type,r.props,r.key,r.ref?r.ref:null,r.__v):e.__k[s]=r,u=s+d,r.__=e,r.__b=e.__b+1,l=null,(c=r.__i=Fn(r,a,u,h))!=-1&&(h--,(l=a[c])&&(l.__u|=2)),l==null||l.__v==null?(c==-1&&(i>p?d--:i<p&&d++),typeof r.type!="function"&&(r.__u|=4)):c!=u&&(c==u-1?d--:c==u+1?d++:(c>u?d--:d++,r.__u|=4))):e.__k[s]=null;if(h)for(s=0;s<p;s++)(l=a[s])!=null&&(2&l.__u)==0&&(l.__e==n&&(n=Ae(l)),za(l,l));return n}function xa(e,t,a){var n,i;if(typeof e.type=="function"){for(n=e.__k,i=0;n&&i<n.length;i++)n[i]&&(n[i].__=e,t=xa(n[i],t,a));return t}e.__e!=t&&(t&&e.type&&!t.parentNode&&(t=Ae(e)),t=a.insertBefore(e.__e,t||null));do t=t&&t.nextSibling;while(t!=null&&t.nodeType==8);return t}function Fn(e,t,a,n){var i,s,r,l=e.key,u=e.type,c=t[a],p=c!=null&&(2&c.__u)==0;if(c===null&&l==null||p&&l==c.key&&u==c.type)return a;if(n>(p?1:0)){for(i=a-1,s=a+1;i>=0||s<t.length;)if((c=t[r=i>=0?i--:s++])!=null&&(2&c.__u)==0&&l==c.key&&u==c.type)return r}return-1}function ga(e,t,a){t[0]=="-"?e.setProperty(t,a??""):e[t]=a==null?"":typeof a!="number"||Un.test(t)?a:a+"px"}function dt(e,t,a,n,i){var s,r;e:if(t=="style")if(typeof a=="string")e.style.cssText=a;else{if(typeof n=="string"&&(e.style.cssText=n=""),n)for(t in n)a&&t in a||ga(e.style,t,"");if(a)for(t in a)n&&a[t]==n[t]||ga(e.style,t,a[t])}else if(t[0]=="o"&&t[1]=="n")s=t!=(t=t.replace(wa,"$1")),r=t.toLowerCase(),t=r in e||t=="onFocusOut"||t=="onFocusIn"?r.slice(2):t.slice(2),e.l||(e.l={}),e.l[t+s]=a,a?n?a[Qe]=n[Qe]:(a[Qe]=Ht,e.addEventListener(t,s?Dt:It,s)):e.removeEventListener(t,s?Dt:It,s);else{if(i=="http://www.w3.org/2000/svg")t=t.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(t!="width"&&t!="height"&&t!="href"&&t!="list"&&t!="form"&&t!="tabIndex"&&t!="download"&&t!="rowSpan"&&t!="colSpan"&&t!="role"&&t!="popover"&&t in e)try{e[t]=a??"";break e}catch{}typeof a=="function"||(a==null||a===!1&&t[4]!="-"?e.removeAttribute(t):e.setAttribute(t,t=="popover"&&a==1?"":a))}}function ba(e){return function(t){if(this.l){var a=this.l[t.type+e];if(t[pt]==null)t[pt]=Ht++;else if(t[pt]<a[Qe])return;return a(F.event?F.event(t):t)}}}function Ut(e,t,a,n,i,s,r,l,u,c){var p,h,d,m,g,v,k,T,x,L,_,I,z,M,V,K,X=t.type;if(t.constructor!==void 0)return null;128&a.__u&&(u=!!(32&a.__u),s=[l=t.__e=a.__e]),(p=F.__b)&&p(t);e:if(typeof X=="function"){h=r.length;try{if(x=t.props,L=X.prototype&&X.prototype.render,_=(p=X.contextType)&&n[p.__c],I=p?_?_.props.value:p.__:n,a.__c?T=(d=t.__c=a.__c).__=d.__E:(L?t.__c=d=new X(x,I):(t.__c=d=new Pe(x,I),d.constructor=X,d.render=Vn),_&&_.sub(d),d.state||(d.state={}),d.__n=n,m=d.__d=!0,d.__h=[],d._sb=[]),L&&d.__s==null&&(d.__s=d.state),L&&X.getDerivedStateFromProps!=null&&(d.__s==d.state&&(d.__s=ye({},d.__s)),ye(d.__s,X.getDerivedStateFromProps(x,d.__s))),g=d.props,v=d.state,d.__v=t,m)L&&X.getDerivedStateFromProps==null&&d.componentWillMount!=null&&d.componentWillMount(),L&&d.componentDidMount!=null&&d.__h.push(d.componentDidMount);else{if(L&&X.getDerivedStateFromProps==null&&x!==g&&d.componentWillReceiveProps!=null&&d.componentWillReceiveProps(x,I),t.__v==a.__v||!d.__e&&d.shouldComponentUpdate!=null&&d.shouldComponentUpdate(x,d.__s,I)===!1){t.__v!=a.__v&&(d.props=x,d.state=d.__s,d.__d=!1),t.__e=a.__e,t.__k=a.__k,t.__k.some(function(he){he&&(he.__=t)}),mt.push.apply(d.__h,d._sb),d._sb=[],d.__h.length&&r.push(d),l=Ae(a);break e}d.componentWillUpdate!=null&&d.componentWillUpdate(x,d.__s,I),L&&d.componentDidUpdate!=null&&d.__h.push(function(){d.componentDidUpdate(g,v,k)})}if(d.context=I,d.props=x,d.__P=e,d.__e=!1,z=F.__r,M=0,L)d.state=d.__s,d.__d=!1,z&&z(t),p=d.render(d.props,d.state,d.context),mt.push.apply(d.__h,d._sb),d._sb=[];else do d.__d=!1,z&&z(t),p=d.render(d.props,d.state,d.context),d.state=d.__s;while(d.__d&&++M<25);d.state=d.__s,d.getChildContext!=null&&(n=ye(ye({},n),d.getChildContext())),L&&!m&&d.getSnapshotBeforeUpdate!=null&&(k=d.getSnapshotBeforeUpdate(g,v)),V=p!=null&&p.type===Xe&&p.key==null?Ea(p.props.children):p,l=Ma(e,vt(V)?V:[V],t,a,n,i,s,r,l,u,c),d.base=t.__e,t.__u&=-161,d.__h.length&&r.push(d),T&&(d.__E=d.__=null)}catch(he){if(r.length=h,t.__v=null,u||s!=null){if(he.then){for(t.__u|=u?160:128;l&&l.nodeType==8&&l.nextSibling;)l=l.nextSibling;s!=null&&(s[s.indexOf(l)]=null),t.__e=l}else if(s!=null)for(K=s.length;K--;)Nt(s[K])}else t.__e=a.__e;t.__k==null&&(t.__k=a.__k||[]),he.then||Sa(t),F.__e(he,t,a)}}else s==null&&t.__v==a.__v?(t.__k=a.__k,t.__e=a.__e):l=t.__e=jn(a.__e,t,a,n,i,s,r,u,c);return(p=F.diffed)&&p(t),128&t.__u?void 0:l}function Sa(e){e&&(e.__c&&(e.__c.__e=!0),e.__k&&e.__k.some(Sa))}function Ta(e,t,a){for(var n=0;n<a.length;n++)Bt(a[n],a[++n],a[++n]);F.__c&&F.__c(t,e),e.some(function(i){try{e=i.__h,i.__h=[],e.some(function(s){s.call(i)})}catch(s){F.__e(s,i.__v)}})}function Ea(e){return typeof e!="object"||e==null||e.__b>0?e:vt(e)?e.map(Ea):e.constructor!==void 0?null:ye({},e)}function jn(e,t,a,n,i,s,r,l,u){var c,p,h,d,m,g,v,k=a.props||ht,T=t.props,x=t.type;if(x=="svg"?i="http://www.w3.org/2000/svg":x=="math"?i="http://www.w3.org/1998/Math/MathML":i||(i="http://www.w3.org/1999/xhtml"),s!=null){for(c=0;c<s.length;c++)if((m=s[c])&&"setAttribute"in m==!!x&&(x?m.localName==x:m.nodeType==3)){e=m,s[c]=null;break}}if(e==null){if(x==null)return document.createTextNode(T);e=document.createElementNS(i,x,T.is&&T),l&&(F.__m&&F.__m(t,s),l=!1),s=null}if(x==null)k===T||l&&e.data==T||(e.data=T);else{if(s=x=="textarea"&&T.defaultValue!=null?null:s&&ft.call(e.childNodes),!l&&s!=null)for(k={},c=0;c<e.attributes.length;c++)k[(m=e.attributes[c]).name]=m.value;for(c in k)m=k[c],c=="dangerouslySetInnerHTML"?h=m:c=="children"||c in T||c=="value"&&"defaultValue"in T||c=="checked"&&"defaultChecked"in T||dt(e,c,null,m,i);for(c in T)m=T[c],c=="children"?d=m:c=="dangerouslySetInnerHTML"?p=m:c=="value"?g=m:c=="checked"?v=m:l&&typeof m!="function"||k[c]===m||dt(e,c,m,k[c],i);if(p)l||h&&(p.__html==h.__html||p.__html==e.innerHTML)||(e.innerHTML=p.__html),t.__k=[];else if(h&&(e.innerHTML=""),Ma(t.type=="template"?e.content:e,vt(d)?d:[d],t,a,n,x=="foreignObject"?"http://www.w3.org/1999/xhtml":i,s,r,s?s[0]:a.__k&&Ae(a,0),l,u),s!=null)for(c=s.length;c--;)Nt(s[c]);l&&x!="textarea"||(c="value",x=="progress"&&g==null?e.removeAttribute("value"):g!=null&&(g!==e[c]||x=="progress"&&!g||x=="option"&&g!=k[c])&&dt(e,c,g,k[c],i),c="checked",v!=null&&v!=e[c]&&dt(e,c,v,k[c],i))}return e}function Bt(e,t,a){try{if(typeof e=="function"){var n=typeof e.__u=="function";n&&e.__u(),n&&t==null||(e.__u=e(t))}else e.current=t}catch(i){F.__e(i,a)}}function za(e,t,a){var n,i;if(F.unmount&&F.unmount(e),(n=e.ref)&&(n.current&&n.current!=e.__e||Bt(n,null,t)),(n=e.__c)!=null){if(n.componentWillUnmount)try{n.componentWillUnmount()}catch(s){F.__e(s,t)}n.base=n.__P=n.__n=null}if(n=e.__k)for(i=0;i<n.length;i++)n[i]&&za(n[i],t,a||typeof e.type!="function");a||Nt(e.__e),e.__c=e.__=e.__e=void 0}function Vn(e,t,a){return this.constructor(e,a)}function gt(e,t,a){var n,i,s,r;t==document&&(t=document.documentElement),F.__&&F.__(e,t),i=(n=typeof a=="function")?null:a&&a.__k||t.__k,s=[],r=[],Ut(t,e=(!n&&a||t).__k=Ot(Xe,null,[e]),i||ht,ht,t.namespaceURI,!n&&a?[a]:i?null:t.firstChild?ft.call(t.childNodes):null,s,!n&&a?a:i?i.__e:t.firstChild,n,r),Ta(s,e,r),e.props.children=null}ft=mt.slice,F={__e:function(e,t,a,n){for(var i,s,r;t=t.__;)if((i=t.__c)&&!i.__)try{if((s=i.constructor)&&s.getDerivedStateFromError!=null&&(i.setState(s.getDerivedStateFromError(e)),r=i.__d),i.componentDidCatch!=null&&(i.componentDidCatch(e,n||{}),r=i.__d),r)return i.__E=i}catch(l){e=l}throw e}},_a=0,Nn=function(e){return e!=null&&e.constructor===void 0},Pe.prototype.setState=function(e,t){var a;a=this.__s!=null&&this.__s!=this.state?this.__s:this.__s=ye({},this.state),typeof e=="function"&&(e=e(ye({},a),this.props)),e&&ye(a,e),e!=null&&this.__v&&(t&&this._sb.push(t),va(this))},Pe.prototype.forceUpdate=function(e){this.__v&&(this.__e=!0,e&&this.__h.push(e),va(this))},Pe.prototype.render=Xe,Me=[],ya=typeof Promise=="function"?Promise.prototype.then.bind(Promise.resolve()):setTimeout,ka=function(e,t){return e.__v.__b-t.__v.__b},$t.__r=0,Rt=Math.random().toString(8),pt="__d"+Rt,Qe="__a"+Rt,wa=/(PointerCapture)$|Capture$/i,Ht=0,It=ba(!1),Dt=ba(!0),On=0;var qe,W,qt,Pa,Ze=0,Oa=[],J=F,Aa=J.__b,La=J.__r,Ra=J.diffed,Ia=J.__c,Da=J.unmount,Ha=J.__;function _t(e,t){J.__h&&J.__h(W,e,Ze||t),Ze=0;var a=W.__H||(W.__H={__:[],__h:[]});return e>=a.__.length&&a.__.push({}),a.__[e]}function b(e){return Ze=1,yt(Ua,e)}function yt(e,t,a){var n=_t(qe++,2);if(n.t=e,!n.__c&&(n.__=[a?a(t):Ua(void 0,t),function(l){var u=n.__N?n.__N[0]:n.__[0],c=n.t(u,l);u!==c&&(n.__N=[c,n.__[1]],n.__c.setState({}))}],n.__c=W,!W.__f)){var i=function(l,u,c){if(!n.__c.__H)return!0;var p=!1,h=n.__c.props!==l;if(n.__c.__H.__.some(function(m){if(m.__N){p=!0;var g=m.__[0];m.__=m.__N,m.__N=void 0,g!==m.__[0]&&(h=!0)}}),s){var d=s.call(this,l,u,c);return p?d||h:d}return!p||h};W.__f=!0;var s=W.shouldComponentUpdate,r=W.componentWillUpdate;W.componentWillUpdate=function(l,u,c){if(this.__e){var p=s;s=void 0,i(l,u,c),s=p}r&&r.call(this,l,u,c)},W.shouldComponentUpdate=i}return n.__N||n.__}function N(e,t){var a=_t(qe++,3);!J.__s&&Gt(a.__H,t)&&(a.__=e,a.u=t,W.__H.__h.push(a))}function jt(e,t){var a=_t(qe++,4);!J.__s&&Gt(a.__H,t)&&(a.__=e,a.u=t,W.__h.push(a))}function j(e){return Ze=5,Vt(function(){return{current:e}},[])}function Vt(e,t){var a=_t(qe++,7);return Gt(a.__H,t)&&(a.__=e(),a.__H=t,a.__h=e),a.__}function Wt(e,t){return Ze=8,Vt(function(){return e},t)}function Wn(){for(var e;e=Oa.shift();){var t=e.__H;if(e.__P&&t)try{t.__h.some(bt),t.__h.some(Ft),t.__h=[]}catch(a){t.__h=[],J.__e(a,e.__v)}}}J.__b=function(e){W=null,Aa&&Aa(e)},J.__=function(e,t){e&&t.__k&&t.__k.__m&&(e.__m=t.__k.__m),Ha&&Ha(e,t)},J.__r=function(e){La&&La(e),qe=0;var t=(W=e.__c).__H;t&&(qt===W?(t.__h=[],W.__h=[],t.__.some(function(a){a.__N&&(a.__=a.__N),a.u=a.__N=void 0})):(t.__h.some(bt),t.__h.some(Ft),t.__h=[],qe=0)),qt=W},J.diffed=function(e){Ra&&Ra(e);var t=e.__c;t&&t.__H&&(t.__H.__h.length&&(Oa.push(t)!==1&&Pa===J.requestAnimationFrame||((Pa=J.requestAnimationFrame)||Gn)(Wn)),t.__H.__.some(function(a){a.u&&(a.__H=a.u,a.u=void 0)})),qt=W=null},J.__c=function(e,t){t.some(function(a){try{a.__h.some(bt),a.__h=a.__h.filter(function(n){return!n.__||Ft(n)})}catch(n){t.some(function(i){i.__h&&(i.__h=[])}),t=[],J.__e(n,a.__v)}}),Ia&&Ia(e,t)},J.unmount=function(e){Da&&Da(e);var t,a=e.__c;a&&a.__H&&(a.__H.__.some(function(n){try{bt(n)}catch(i){t=i}}),a.__H=void 0,t&&J.__e(t,a.__v))};var Na=typeof requestAnimationFrame=="function";function Gn(e){var t,a=function(){clearTimeout(n),Na&&cancelAnimationFrame(t),setTimeout(e)},n=setTimeout(a,35);Na&&(t=requestAnimationFrame(a))}function bt(e){var t=W,a=e.__c;typeof a=="function"&&(e.__c=void 0,a()),W=t}function Ft(e){var t=W;e.__c=e.__(),W=t}function Gt(e,t){return!e||e.length!==t.length||t.some(function(a,n){return a!==e[n]})}function Ua(e,t){return typeof t=="function"?t(e):t}var qa=function(e,t,a,n){var i;t[0]=0;for(var s=1;s<t.length;s++){var r=t[s++],l=t[s]?(t[0]|=r?1:2,a[t[s++]]):t[++s];r===3?n[0]=l:r===4?n[1]=Object.assign(n[1]||{},l):r===5?(n[1]=n[1]||{})[t[++s]]=l:r===6?n[1][t[++s]]+=l+"":r?(i=e.apply(l,qa(e,l,a,["",null])),n.push(i),l[0]?t[0]|=2:(t[s-2]=0,t[s]=i)):n.push(l)}return n},Ba=new Map;function Fa(e){var t=Ba.get(this);return t||(t=new Map,Ba.set(this,t)),(t=qa(this,t.get(e)||(t.set(e,t=(function(a){for(var n,i,s=1,r="",l="",u=[0],c=function(d){s===1&&(d||(r=r.replace(/^\s*\n\s*|\s*\n\s*$/g,"")))?u.push(0,d,r):s===3&&(d||r)?(u.push(3,d,r),s=2):s===2&&r==="..."&&d?u.push(4,d,0):s===2&&r&&!d?u.push(5,0,!0,r):s>=5&&((r||!d&&s===5)&&(u.push(s,0,r,i),s=6),d&&(u.push(s,d,0,i),s=6)),r=""},p=0;p<a.length;p++){p&&(s===1&&c(),c(p));for(var h=0;h<a[p].length;h++)n=a[p][h],s===1?n==="<"?(c(),u=[u],s=3):r+=n:s===4?r==="--"&&n===">"?(s=1,r=""):r=n+r[0]:l?n===l?l="":r+=n:n==='"'||n==="'"?l=n:n===">"?(c(),s=1):s&&(n==="="?(s=5,i=r,r=""):n==="/"&&(s<5||a[p][h+1]===">")?(c(),s===3&&(u=u[0]),s=u,(u=u[0]).push(2,0,s),s=0):n===" "||n==="	"||n===`
`||n==="\r"?(c(),s=2):r+=n),s===3&&r==="!--"&&(s=4,u=u[0])}return c(),u})(e)),t),arguments,[])).length>1?t:t[0]}var o=Fa.bind(Ot);var A={embedded:!1,root:null,fetch:(...e)=>fetch(...e),streamTransport:"sse"};function Jt(e){Object.assign(A,e)}function Kn(){return A.root&&A.root.clientWidth||window.innerWidth}function at(){return Kn()<=900}function Le(e,t,a){let n=A.embedded&&A.root?A.root:document;return n.addEventListener(e,t,a),()=>n.removeEventListener(e,t,a)}function ge(e){if(e)try{e.focus({preventScroll:A.embedded})}catch{e.focus()}}function ja(e){if(!e)return;let t=e.closest(".messages, .sheet-body, .main");if(!t)return;let a=e.getBoundingClientRect().top-t.getBoundingClientRect().top;t.scrollTo({top:t.scrollTop+a-Math.max(0,(t.clientHeight-e.offsetHeight)/2),behavior:"smooth"})}function Va(e){return(A.root||document).querySelector(`#${CSS.escape(e)}`)}var Kt=new Set,D={ready:!1,authRequired:!1,appName:"foxfire",profile:{},prefs:{},gen:{},defaults:{},styles:{},limits:{},characters:[],personas:[],chats:[],mutedWords:[],status:{ready:!1},sidebarOpen:!0,fullscreen:!1,toasts:[],modal:null};function R(e){Object.assign(D,typeof e=="function"?e(D):e),Kt.forEach(t=>t())}function O(){let[,e]=yt(t=>t+1,0);return N(()=>(Kt.add(e),()=>Kt.delete(e)),[]),D}var Yt=new Set,Qt={pathname:"/",search:"",hash:""},et=[];function Yn(e){let t=new URL(e,"http://app.local");return{pathname:t.pathname,search:t.search,hash:t.hash}}function Wa(){return A.embedded?Qt:{pathname:location.pathname,search:location.search,hash:location.hash}}function Xt(){Yt.forEach(e=>e())}function E(e,{replace:t=!1}={}){let a=Wa();if(e===a.pathname+a.search+a.hash)return;A.embedded?(t||et.push(a),et.length>50&&et.shift(),Qt=Yn(e)):history[t?"replaceState":"pushState"]({},"",e),Xt(),at()&&R({sidebarOpen:!1});let n=A.root&&A.root.querySelector(".main");n&&!t&&(n.scrollTop=0)}function wt(e="/"){if(A.embedded){et.length?(Qt=et.pop(),Xt()):E(e);return}history.length>1?history.back():E(e)}window.addEventListener("popstate",()=>{A.embedded||Xt()});function nt(){let[,e]=yt(a=>a+1,0);N(()=>(Yt.add(e),()=>Yt.delete(e)),[]);let t=Wa();return{path:t.pathname,query:new URLSearchParams(t.search),hash:t.hash.replace(/^#/,"")}}function ae(e,t){!A.embedded&&(e.metaKey||e.ctrlKey||e.shiftKey||e.button===1)||(e.preventDefault(),E(t))}var kt=class extends Error{constructor(t,a){super(t),this.status=a}};async function Zt(e){let t=`${e.status} ${e.statusText||"Error"}`;try{let a=await e.json();a.detail&&(t=typeof a.detail=="string"?a.detail:JSON.stringify(a.detail))}catch{}return e.status===401&&R({authRequired:!0}),new kt(t,e.status)}async function w(e,{method:t="GET",body:a,raw:n,headers:i={}}={}){let s={method:t,headers:{...i},credentials:"same-origin"};n!==void 0?s.body=n:a!==void 0&&(s.headers["Content-Type"]="application/json",s.body=JSON.stringify(a));let r;try{r=await A.fetch(e,s)}catch{throw new kt(A.embedded?"Lost connection to the notebook. Re-run the app cell.":"Network error. Is the server still running?",0)}if(!r.ok)throw await Zt(r);return(r.headers.get("content-type")||"").includes("application/json")?r.json():r.text()}async function Ga(e,{body:t,method:a="POST",signal:n,onEvent:i}){if(A.streamTransport==="ws"&&!A.embedded&&typeof WebSocket<"u")return Jn(e,{body:t,method:a,signal:n,onEvent:i});let s={method:a,credentials:"same-origin",signal:n,headers:{Accept:"text/event-stream"}};a!=="GET"&&(s.headers["Content-Type"]="application/json",s.body=JSON.stringify(t||{}));let r=await A.fetch(e,s);if(!r.ok)throw await Zt(r);let l=r.body.getReader(),u=new TextDecoder,c="";for(;;){let{value:p,done:h}=await l.read();if(h)break;c+=u.decode(p,{stream:!0});let d;for(;(d=c.indexOf(`

`))>=0;){let m=c.slice(0,d);c=c.slice(d+2);let g="message",v="";for(let k of m.split(`
`))k.startsWith("event:")?g=k.slice(6).trim():k.startsWith("data:")&&(v+=k.slice(5).trimStart());v&&i(g,JSON.parse(v))}}}async function Jn(e,{body:t,method:a,signal:n,onEvent:i}){let s;if(a==="GET"){let l=e.match(/\/api\/generations\/([^/]+)\//);s=l&&l[1]}else{let l=await w(e,{method:a,body:t||{},headers:{"X-Stream":"ws"}});i("start",l),s=l.generation&&l.generation.id}if(!s)return;let r=`${location.protocol==="https:"?"wss:":"ws:"}//${location.host}/api/generations/${encodeURIComponent(s)}/ws`;for(let l=0;l<4;l++){if(await new Promise((c,p)=>{let h=new WebSocket(r),d=!1,m=()=>{try{h.close()}catch{}p(new DOMException("Aborted","AbortError"))};if(n){if(n.aborted)return m();n.addEventListener("abort",m,{once:!0})}h.onmessage=g=>{let v;try{v=JSON.parse(g.data)}catch{return}if(v.event!=="ping"){if(v.event==="error"&&v.data&&v.data.gone){d=!0;return}i(v.event,v.data),(v.event==="done"||v.event==="error")&&(d=!0)}},h.onclose=()=>{n&&n.removeEventListener("abort",m),c(d)}}))return;await new Promise(c=>setTimeout(c,600*(l+1)))}}async function Ka(e){if(!e)return"";if(e.size>12*1024*1024)throw new Error("Image is too large (max 12 MB)");let{url:t}=await w("/api/upload",{method:"POST",raw:e,headers:{"Content-Type":e.type||"application/octet-stream"}});return t}function Fe(e="image/*"){return new Promise(t=>{let a=document.createElement("input");a.type="file",a.accept=e,a.onchange=()=>t(a.files[0]||null),a.click()})}function Qn(e,t){let n=(e.headers.get("content-disposition")||"").match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);return n?decodeURIComponent(n[1]):t.split("?")[0].split("/").pop()||"download"}async function ce(e){if(!A.embedded){let t=document.createElement("a");t.href=e,t.download="",document.body.appendChild(t),t.click(),t.remove();return}try{let t=await A.fetch(e,{method:"GET"});if(!t.ok)throw await Zt(t);let a=await t.blob(),n=URL.createObjectURL(a),i=document.createElement("a");i.href=n,i.download=Qn(t,e),(A.root||document.body).appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),6e4)}catch(t){S(t)}}var Xn=0;function B(e,t="info",a=3200){let n=++Xn;R({toasts:[...D.toasts,{id:n,message:e,kind:t}]}),setTimeout(()=>R({toasts:D.toasts.filter(i=>i.id!==n)}),a)}function S(e){B(e&&e.message?e.message:String(e),"error",5e3)}var tt=null;function be(e){R({modal:e})}function se(){R({modal:null}),tt&&(tt(!1),tt=null)}function re({title:e,body:t,confirm:a="Confirm",danger:n=!1}){return new Promise(i=>{tt=i,R({modal:{kind:"confirm",title:e,body:t,confirm:a,danger:n,resolve:s=>{tt=null,R({modal:null}),i(s)}}})})}async function Z(){try{R({chats:await w("/api/chats?limit=200")})}catch{}}async function oe(){try{R({characters:await w("/api/characters")})}catch{}}async function Re(){try{R({personas:await w("/api/personas")})}catch{}}function _e(e){return D.characters.find(t=>t.id===e)}function xe(e){return e=Number(e)||0,e<1e3?String(e):e<1e6?(e/1e3).toFixed(1).replace(/\.0$/,"")+"k":(e/1e6).toFixed(1).replace(/\.0$/,"")+"m"}function je(e){let t=Date.now()/1e3-e;return t<60?"just now":t<3600?`${Math.floor(t/60)}m ago`:t<86400?`${Math.floor(t/3600)}h ago`:t<86400*7?`${Math.floor(t/86400)}d ago`:new Date(e*1e3).toLocaleDateString()}function Se(e){return(e||"").replace(/[*_~`#>]/g,"").replace(/\s+/g," ").trim()}function C(...e){return e.filter(Boolean).join(" ")}function Ve(e,t){return`${e} ${t}${e===1?"":"s"}`}function Ct(e){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(e).then(()=>B("Copied"),()=>B("Could not copy","error"));let t=document.createElement("textarea");return t.value=e,document.body.appendChild(t),t.select(),document.execCommand("copy"),t.remove(),B("Copied"),Promise.resolve()}function de(e){return R({prefs:{...D.prefs,...e}}),Mt(),w("/api/settings",{method:"PATCH",body:{prefs:e}}).catch(S)}function Mt(){let e=D.prefs.theme||"dark",t=e==="dark"||e==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches,a=A.embedded?[A.root]:[A.root,document.documentElement];for(let n of a)n&&(n.dataset.theme=t?"dark":"light",n.dataset.fontSize=D.prefs.font_size||"md");try{localStorage.setItem("cc-theme",t?"dark":"light")}catch{}}var Ya={archive:'<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',"arrow-left":'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',"arrow-right":'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',"arrow-up":'<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',asterisk:'<path d="M12 5v14"/><path d="m18.065 8.496-12.125 7"/><path d="m5.94 8.504 12.125 7"/>',"audio-lines":'<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>',"book-open":'<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',bookmark:'<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',bot:'<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',brain:'<path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"/><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"/><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77"/><path d="M18 18a4 4 0 0 0 2-7.465"/><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"/><path d="M6 18a4 4 0 0 1-2-7.465"/><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77"/>',captions:'<rect width="18" height="14" x="3" y="5" rx="2" ry="2"/><path d="M7 15h4m4 0h2M7 11h2m4 0h4"/>',check:'<path d="M20 6 9 17l-5-5"/>',"chevron-down":'<path d="m6 9 6 6 6-6"/>',"chevron-left":'<path d="m15 18-6-6 6-6"/>',"chevron-right":'<path d="m9 18 6-6-6-6"/>',"chevron-up":'<path d="m18 15-6-6-6 6"/>',"chevrons-left":'<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',"circle-help":'<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',"circle-plus":'<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',"circle-user-round":'<path d="M17.925 20.056a6 6 0 0 0-11.851.001"/><circle cx="12" cy="11" r="4"/><circle cx="12" cy="12" r="10"/>',clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',compass:'<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',copy:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',cpu:'<path d="M12 20v2"/><path d="M12 2v2"/><path d="M17 20v2"/><path d="M17 2v2"/><path d="M2 12h2"/><path d="M2 17h2"/><path d="M2 7h2"/><path d="M20 12h2"/><path d="M20 17h2"/><path d="M20 7h2"/><path d="M7 20v2"/><path d="M7 2v2"/><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/>',download:'<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',drama:'<path d="M10 11h.01"/><path d="M14 6h.01"/><path d="M18 6h.01"/><path d="M6.5 13.1h.01"/><path d="M22 5c0 9-4 12-6 12s-6-3-6-12q0-3 6-3c6 0 6 1 6 3"/><path d="M17.4 9.9c-.8.8-2 .8-2.8 0"/><path d="M10.1 7.1C9 7.2 7.7 7.7 6 8.6c-3.5 2-4.7 3.9-3.7 5.6 4.5 7.8 9.5 8.4 11.2 7.4.9-.5 1.9-2.1 1.9-4.7"/><path d="M9.1 16.5c.3-1.1 1.4-1.7 2.4-1.4"/>',ellipsis:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',"ellipsis-vertical":'<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',"external-link":'<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',eye:'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',"eye-off":'<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',"fast-forward":'<path d="M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z"/><path d="M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z"/>',"file-json":'<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1"/><path d="M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1"/>',flag:'<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',flame:'<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',gauge:'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',ghost:'<path d="M15 10v1"/><path d="M7.528 20.472a1.6 1.6 0 0 1 2.277 0l1.057 1.056a1.6 1.6 0 0 0 2.276 0l1.057-1.056a1.6 1.6 0 0 1 2.277 0l1.114 1.114a1.4 1.4 0 0 0 2.414-1V10a8 8 0 0 0-16 0v10.586a1.4 1.4 0 0 0 2.414 1z"/><path d="M9 10v1"/>',"git-branch":'<path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>',globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',heart:'<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',house:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',image:'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',layers:'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',lightbulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',link:'<path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13"/><path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11"/><path d="m9 15 6-6"/>',"list-filter":'<path d="M2 5h20"/><path d="M6 12h12"/><path d="M9 19h6"/>',"loader-circle":'<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',lock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',"log-out":'<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',mail:'<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',"maximize-2":'<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>',menu:'<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',"message-circle":'<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',"message-square-plus":'<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M12 8v6"/><path d="M9 11h6"/>',"message-square-text":'<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M7 11h10"/><path d="M7 15h6"/><path d="M7 7h8"/>',"messages-square":'<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',mic:'<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',"mic-off":'<path d="M12 19v3"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M16.95 16.95A7 7 0 0 1 5 12v-2"/><path d="M18.89 13.23A7 7 0 0 0 19 12v-2"/><path d="m2 2 20 20"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/>',"minimize-2":'<path d="m14 10 7-7"/><path d="M20 10h-6V4"/><path d="m3 21 7-7"/><path d="M4 14h6v6"/>',moon:'<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',notebook:'<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M16 2v20"/>',"notebook-pen":'<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>',palette:'<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',"panel-left-close":'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',"panel-left-open":'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',pause:'<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',pencil:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',phone:'<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',"phone-off":'<path d="M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272"/><path d="M22 2 2 22"/><path d="M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473"/>',pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',"pin-off":'<path d="M12 17v5"/><path d="M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89"/><path d="m2 2 20 20"/><path d="M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11"/>',play:'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',"refresh-cw":'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',"rotate-ccw":'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',search:'<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',send:'<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/>',settings:'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',"share-2":'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',"sliders-horizontal":'<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',sparkles:'<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',split:'<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>',square:'<rect width="18" height="18" x="3" y="3" rx="2"/>',"square-pen":'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>',star:'<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',swords:'<path d="m13 19 6-6"/><path d="M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5"/><path d="m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="m5 14 4 4"/><path d="m5 21-2-2"/><path d="M7.5 16.5 4 20"/>',"text-quote":'<path d="M17 5H3"/><path d="M21 12H8"/><path d="M21 19H8"/><path d="M3 12v7"/>',theater:'<path d="M2 10s3-3 3-8"/><path d="M22 10s-3-3-3-8"/><path d="M10 2c0 4.4-3.6 8-8 8"/><path d="M14 2c0 4.4 3.6 8 8 8"/><path d="M2 10s2 2 2 5"/><path d="M22 10s-2 2-2 5"/><path d="M8 15h8"/><path d="M2 22v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1"/><path d="M14 22v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1"/>',"thumbs-down":'<path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88"/><path d="M17 14V2"/>',"thumbs-up":'<path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88"/><path d="M7 10v12"/>',"trash-2":'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',"trending-up":'<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',"triangle-alert":'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',"undo-2":'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',upload:'<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',"user-plus":'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',"user-round":'<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',"user-round-pen":'<path d="M2 21a8 8 0 0 1 10.821-7.487"/><path d="M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/><circle cx="10" cy="8" r="5"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',"volume-2":'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',"volume-x":'<path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z"/><path d="m16.5 14.5 5-5"/><path d="m16.5 9.5 5 5"/>',wand:'<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>',"wand-sparkles":'<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',"wifi-off":'<path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/>',x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',zap:'<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>'};function f({name:e,size:t=20,class:a="",stroke:n=2,fill:i="none",title:s}){return o`<svg class=${C("icon",a)} width=${t} height=${t} viewBox="0 0 24 24" fill=${i}
    stroke="currentColor" stroke-width=${n} stroke-linecap="round" stroke-linejoin="round"
    aria-hidden=${s?void 0:"true"} role=${s?"img":void 0}
    dangerouslySetInnerHTML=${{__html:(s?`<title>${s}</title>`:"")+(Ya[e]||"")}}></svg>`}var ea=new Map;function Ja(e){return A.embedded&&typeof e=="string"&&(e.startsWith("/media/")||e.startsWith("/api/"))}function xt(e){let[t,a]=b(()=>Ja(e)?ea.get(e)||"":e||"");return N(()=>{if(!Ja(e)){a(e||"");return}let n=ea.get(e);if(n){a(n);return}let i=!0;return a(""),A.fetch(e,{method:"GET"}).then(s=>s.ok?s.blob():null).then(s=>{if(!s)return;let r=URL.createObjectURL(s);ea.set(e,r),i&&a(r)}).catch(()=>{}),()=>{i=!1}},[e]),t}var Qa=[["#f97316","#9f1239"],["#6366f1","#1e1b4b"],["#14b8a6","#134e4a"],["#e11d48","#4c0519"],["#a855f7","#3b0764"],["#0ea5e9","#0c4a6e"],["#f59e0b","#78350f"],["#22c55e","#14532d"],["#ec4899","#500724"],["#64748b","#0f172a"]];function Zn(e){let t=0;for(let a=0;a<e.length;a++)t=t*31+e.charCodeAt(a)|0;return Math.abs(t)}function H({src:e,name:t="",size:a=40,class:n="",round:i=!0,height:s}){let r=a,l=s||a,u=`width:${r}px;height:${l}px;font-size:${Math.round(Math.min(r,l)*.45)}px`,c=i?"avatar round":"avatar",p=xt(e&&!e.startsWith("gen:")?e:"");if(e&&e.startsWith("gen:")){let[,g,v,k]=e.split(":");return o`<div class=${C(c,"gen",n)} style=${`${u};background:linear-gradient(135deg,${v||"#888"},${k||"#222"})`}
      role="img" aria-label=${t}><span>${g}</span></div>`}if(e)return p?o`<img class=${C(c,n)} style=${u} src=${p} alt=${t} loading="lazy" draggable="false" />`:o`<div class=${C(c,"loading",n)} style=${u} role="img" aria-label=${t}></div>`;let[h,d]=Qa[Zn(t||"?")%Qa.length],m=(t||"?").trim().split(/\s+/).slice(0,2).map(g=>g[0]).join("").toUpperCase();return o`<div class=${C(c,"gen",n)} style=${`${u};background:linear-gradient(135deg,${h},${d})`}
    role="img" aria-label=${t}><span class="initials">${m}</span></div>`}function ee({size:e=18}){return o`<span class="spinner" style=${`width:${e}px;height:${e}px`} role="status" aria-label="Loading"></span>`}function Xa(){return o`<span class="typing" role="status" aria-label="Typing"><i></i><i></i><i></i></span>`}function le({checked:e,onChange:t,label:a,hint:n,disabled:i}){return o`<label class=${C("toggle-row",i&&"disabled")}>
    <span class="toggle-text"><span class="toggle-label">${a}</span>${n&&o`<span class="hint">${n}</span>`}</span>
    <button type="button" role="switch" aria-checked=${e?"true":"false"} aria-label=${a} class=${C("switch",e&&"on")}
      disabled=${i} onClick=${()=>t(!e)}><span></span></button>
  </label>`}function Q({label:e,hint:t,value:a,onInput:n,max:i,multiline:s=!1,rows:r=3,placeholder:l="",required:u,autoFocus:c,class:p="",counter:h=!0,mono:d=!1,inputRef:m,toolbar:g}){let v=j(),k=m||v;N(()=>{c&&k.current&&ge(k.current)},[]);let T=(a||"").length,x=i&&T>i,L={ref:k,value:a||"",placeholder:l,maxLength:i||void 0,class:C("input",d&&"mono"),onInput:_=>n(_.target.value),"aria-label":e};return o`<label class=${C("field",p)}>
    <span class="field-head">
      <span class="field-label">${e}${u&&o`<span class="req" aria-hidden="true"> *</span>`}</span>
      ${h&&i?o`<span class=${C("counter",x&&"over")}>${T.toLocaleString()}/${i.toLocaleString()}</span>`:null}
    </span>
    ${g}
    ${s?o`<textarea ...${L} rows=${r}></textarea>`:o`<input type="text" ...${L} />`}
    ${t&&o`<span class="hint">${t}</span>`}
  </label>`}function G({label:e,value:t,min:a,max:n,step:i,onChange:s,hint:r,format:l=u=>u}){return o`<label class="field slider-field">
    <span class="field-head"><span class="field-label">${e}</span><span class="counter">${l(t)}</span></span>
    <input type="range" min=${a} max=${n} step=${i} value=${t} aria-label=${e} onInput=${u=>s(parseFloat(u.target.value))} />
    ${r&&o`<span class="hint">${r}</span>`}
  </label>`}function Ie({options:e,value:t,onChange:a,label:n}){return o`<div class="segmented" role="tablist" aria-label=${n}>
    ${e.map(i=>o`<button type="button" role="tab" aria-selected=${i.value===t?"true":"false"}
      class=${C(i.value===t&&"active")} onClick=${()=>a(i.value)}>
      ${i.icon&&o`<${f} name=${i.icon} size=${16} />`}${i.label}</button>`)}
  </div>`}function De({items:e,icon:t="ellipsis",label:a="More",text:n,align:i="right",buttonClass:s="icon-btn",size:r=18,up:l=!1}){let[u,c]=b(!1),p=j();return N(()=>{if(!u)return;let h=g=>{p.current&&!p.current.contains(g.composedPath?g.composedPath()[0]:g.target)&&c(!1)},d=g=>{g.key==="Escape"&&c(!1)},m=[Le("pointerdown",h),Le("keydown",d)];return()=>m.forEach(g=>g())},[u]),o`<div class=${C("menu-wrap",u&&"open")} ref=${p}>
    <button type="button" class=${s} aria-label=${a} title=${n?void 0:a} aria-haspopup="menu" aria-expanded=${u?"true":"false"}
      onClick=${h=>{h.stopPropagation(),c(!u)}}><${f} name=${t} size=${r} />${n&&o`<span>${n}</span>`}</button>
    ${u&&o`<div class=${C("menu",`menu-${i}`,l&&"menu-up")} role="menu">
      ${e.filter(Boolean).map(h=>h==="-"?o`<div class="menu-sep" role="separator"></div>`:o`
        <button type="button" role="menuitem" class=${C("menu-item",h.danger&&"danger",h.hint&&"with-hint")} disabled=${h.disabled}
          onClick=${d=>{d.stopPropagation(),c(!1),h.onClick()}}>
          ${h.icon&&o`<${f} name=${h.icon} size=${h.hint?18:16} />`}
          <span class="menu-text"><span>${h.label}</span>${h.hint&&o`<span class="menu-hint">${h.hint}</span>`}</span>
        </button>`)}
    </div>`}
  </div>`}function ke({icon:e="message-circle",title:t,body:a,action:n}){return o`<div class="empty">
    <div class="empty-icon"><${f} name=${e} size=${28} /></div>
    <div class="empty-title">${t}</div>
    ${a&&o`<div class="empty-body">${a}</div>`}
    ${n}
  </div>`}function ta(){return o`<div class="toasts" role="status" aria-live="polite">
    ${D.toasts.map(e=>o`<div key=${e.id} class=${C("toast",e.kind)}>${e.message}</div>`)}
  </div>`}function Za(){let e=D.modal;return N(()=>{if(e)return Le("keydown",t=>{t.key==="Escape"&&(e.kind==="confirm"?e.resolve(!1):se())})},[e]),e?e.kind==="confirm"?o`<div class="overlay" onClick=${t=>{t.target===t.currentTarget&&e.resolve(!1)}}>
      <div class="dialog small" role="alertdialog" aria-modal="true" aria-label=${e.title}>
        <h2 class="dialog-title">${e.title}</h2>
        ${e.body&&o`<p class="dialog-body">${e.body}</p>`}
        <div class="dialog-actions">
          <button class="btn ghost" onClick=${()=>e.resolve(!1)}>Cancel</button>
          <button class=${C("btn",e.danger?"danger":"primary")} onClick=${()=>e.resolve(!0)}>${e.confirm}</button>
        </div>
      </div>
    </div>`:o`<div class="overlay" onClick=${t=>{t.target===t.currentTarget&&se()}}>
    <div class=${C("dialog",e.size)} role="dialog" aria-modal="true" aria-label=${e.title}>
      ${e.title&&o`<div class="dialog-head"><h2 class="dialog-title">${e.title}</h2>
        <button class="icon-btn" aria-label="Close" onClick=${se}><${f} name="x" /></button></div>`}
      ${typeof e.render=="function"?o`<${e.render} />`:e.render}
    </div>
  </div>`:null}function en({open:e,onClose:t,title:a,children:n,back:i}){return N(()=>{if(e)return Le("keydown",s=>{s.key==="Escape"&&t()})},[e]),o`<div class=${C("sheet-wrap",e&&"open")} aria-hidden=${e?"false":"true"}>
    <div class="sheet-scrim" onClick=${t}></div>
    <aside class="sheet" role="dialog" aria-label=${a}>
      <div class="sheet-head">
        ${i?o`<button class="icon-btn" aria-label="Back" onClick=${i}><${f} name="arrow-left" /></button>`:null}
        <h2 class="sheet-title">${a}</h2>
        <button class="icon-btn" aria-label="Close" onClick=${t}><${f} name="x" /></button>
      </div>
      <div class="sheet-body">${e?n:null}</div>
    </aside>
  </div>`}function He({value:e,onChange:t,name:a,size:n=96,label:i="Change image",round:s=!0}){let[r,l]=b(!1),u=async()=>{let c=await Fe("image/png,image/jpeg,image/webp,image/gif");if(c){l(!0);try{t(await Ka(c))}catch(p){S(p)}finally{l(!1)}}};return o`<div class="image-picker">
    <button type="button" class=${C("image-picker-btn",s&&"round")} onClick=${u} aria-label=${i} title=${i}>
      <${H} src=${e} name=${a} size=${n} round=${s} />
      <span class="image-picker-badge">${r?o`<${ee} size=${14} />`:o`<${f} name="pencil" size=${14} />`}</span>
    </button>
    ${e&&o`<button type="button" class="link-btn" onClick=${()=>t("")}>Remove</button>`}
  </div>`}var st=new Map,es=600,an=/(^|[^*\w\\])\*(?=[^\s*])([^*\n]*?[^\s*\\]|[^*\n])\*(?![*\w])/g,tn=e=>e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");function aa(e){let t=[];e=e.replace(/`([^`\n]+)`/g,(a,n)=>(t.push(`<code>${n}</code>`),`${t.length-1}`)),e=e.replace(/\*\*\*(?=\S)([^\n]*?\S)\*\*\*/g,"<strong><em>$1</em></strong>"),e=e.replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g,"<strong>$1</strong>"),e=e.replace(/__(?=\S)([^\n]*?\S)__/g,"<strong>$1</strong>");for(let a=0,n=null;a<4&&e!==n;a++)n=e,e=e.replace(an,"$1<em>$2</em>");return e=e.replace(/(^|[^\w\\])_(?=[^\s_])([^_\n]*?[^\s_\\])_(?![\w])/g,"$1<em>$2</em>"),e=e.replace(/~~(?=\S)([^\n]*?\S)~~/g,"<del>$1</del>"),e=e.replace(/\bhttps?:\/\/[^\s<>"')\]]+[^\s<>"')\].,;:!?]/g,a=>`<a href="${a}" target="_blank" rel="noopener noreferrer nofollow">${a}</a>`),e=e.replace(/\\([*_~`\\])/g,"$1"),e.replace(/\u0001(\d+)\u0001/g,(a,n)=>t[+n])}function nn(e){let t=e.split(`
`),a=[],n=[],i=null,s=[],r=()=>{n.length&&a.push(`<p>${n.map(aa).join("<br>")}</p>`),n=[]},l=()=>{i&&a.push(`<${i.type}>${i.items.map(p=>`<li>${aa(p)}</li>`).join("")}</${i.type}>`),i=null},u=()=>{s.length&&a.push(`<blockquote>${nn(s.join(`
`))}</blockquote>`),s=[]},c=()=>{r(),l(),u()};for(let p of t){let h=p.replace(/\s+$/,""),d;if(/^\u0000\d+\u0000$/.test(h.trim())){c(),a.push(h.trim());continue}if(!h.trim()){c();continue}if(d=h.match(/^&gt;\s?(.*)$/)){r(),l(),s.push(d[1]);continue}if(u(),d=h.match(/^(#{1,4})\s+(.*)$/)){c(),a.push(`<h${d[1].length+2}>${aa(d[2])}</h${d[1].length+2}>`);continue}if(/^(-{3,}|\*{3,}|_{3,})$/.test(h.trim())){c(),a.push("<hr>");continue}if(d=h.match(/^\s*[-*+]\s+(.*)$/)){r(),(!i||i.type!=="ul")&&(l(),i={type:"ul",items:[]}),i.items.push(d[1]);continue}if(d=h.match(/^\s*\d+[.)]\s+(.*)$/)){r(),(!i||i.type!=="ol")&&(l(),i={type:"ol",items:[]}),i.items.push(d[1]);continue}if(i&&/^\s{2,}\S/.test(p)){i.items[i.items.length-1]+=" "+h.trim();continue}l(),n.push(h)}return c(),a.join("")}function St(e){e=e||"";let t=st.get(e);if(t!==void 0)return t;let a=[],n=e.replace(/\r\n?/g,`
`);return n=n.replace(/```[^\n`]*\n?([\s\S]*?)(?:```|$)/g,(i,s)=>(a.push(`<pre><code>${tn(s.replace(/\n$/,""))}</code></pre>`),`
\0${a.length-1}\0
`)),n=nn(tn(n)).replace(/\u0000(\d+)\u0000/g,(i,s)=>a[+s]),st.size>es&&st.delete(st.keys().next().value),st.set(e,n),n}function sn(e,{skipActions:t=!0}={}){let a=(e||"").replace(/```[\s\S]*?```/g," ").replace(/\*\*([^*\n]+)\*\*/g,"$1");for(let n=0,i=null;t&&n<4&&a!==i;n++)i=a,a=a.replace(an,"$1 ");return a.replace(/[*_~`#>]/g," ").replace(/\s+/g," ").trim()}var pe="speechSynthesis"in window,na=window.SpeechRecognition||window.webkitSpeechRecognition,Tt=!!na,rn=[];function Te(){if(!pe)return[];let e=speechSynthesis.getVoices();return e.length&&(rn=e),rn}pe&&(Te(),speechSynthesis.addEventListener?.("voiceschanged",Te));var Ne=null;function on(e){return Ne===e&&pe&&speechSynthesis.speaking}function it(e,t={},a=null){return new Promise(n=>{if(!pe)return n();speechSynthesis.cancel();let i=sn(e,{skipActions:t.skip_actions!==!1});if(!i)return n();let s=i.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g)||[i],r=Te().find(c=>c.name===t.name)||null;Ne=a;let l=0,u=()=>{if(l>=s.length||Ne!==a)return Ne===a&&(Ne=null),n();let c=new SpeechSynthesisUtterance(s[l++].trim());r&&(c.voice=r,c.lang=r.lang),c.rate=Number(t.rate)||1,c.pitch=Number(t.pitch)||1,c.onend=u,c.onerror=()=>{Ne=null,n()},speechSynthesis.speak(c)};u()})}function rt(){Ne=null,pe&&speechSynthesis.cancel()}function We({lang:e,onInterim:t}={}){return new Promise((a,n)=>{if(!na)return n(new Error("Speech recognition is not supported in this browser. Try Chrome, Edge or Safari."));let i=new na;i.lang=e||navigator.language||"en-US",i.interimResults=!0,i.continuous=!1,i.maxAlternatives=1;let s="";i.onresult=r=>{let l="";for(let u=r.resultIndex;u<r.results.length;u++){let c=r.results[u][0].transcript;r.results[u].isFinal?s+=c:l+=c}t&&t(s+l)},i.onerror=r=>{r.error==="no-speech"||r.error==="aborted"?a(""):n(new Error(r.error==="not-allowed"?"Microphone permission was denied.":`Speech recognition error: ${r.error}`))},i.onend=()=>a(s.trim()),We.current=i,i.start()})}function ot(){if(We.current){try{We.current.abort()}catch{}We.current=null}}function Ge({persona:e,onDone:t}){let a=O(),[n,i]=b({name:"",description:"",avatar:"",is_default:!1,...e||{}}),[s,r]=b(!1),l=h=>d=>i(m=>({...m,[h]:d})),u=h=>{t?t(h):se()},c=async()=>{r(!0);try{let h={name:n.name,description:n.description,avatar:n.avatar,is_default:n.is_default},d=e?await w(`/api/personas/${e.id}`,{method:"PATCH",body:h}):await w("/api/personas",{method:"POST",body:h});await Re(),B(e?"Persona saved":`Persona ${d.name} created`,"success"),u(d)}catch(h){S(h)}finally{r(!1)}},p=async()=>{if(await re({title:`Delete persona ${e.name}?`,confirm:"Delete",danger:!0}))try{await w(`/api/personas/${e.id}`,{method:"DELETE"}),await Re(),u(null)}catch(h){S(h)}};return o`<div class="dialog-content persona-editor">
    <div class="avatar-field"><${He} value=${n.avatar} onChange=${l("avatar")} name=${n.name||"?"} size=${88} label="Persona image" /></div>
    <${Q} label="Name" required value=${n.name} onInput=${l("name")} max=${a.limits.persona_name||40} placeholder="What characters call you" autoFocus=${!e} />
    <${Q} label="Background" multiline rows=${5} value=${n.description} onInput=${l("description")} max=${a.limits.persona_description||2e3}
      placeholder="Who you are in the story: appearance, personality, history, relationship to the character..." />
    <${le} label="Default for new chats" checked=${n.is_default} onChange=${l("is_default")} />
    <div class="dialog-actions">
      ${e&&o`<button class="btn danger-ghost" onClick=${p}>Delete</button>`}
      <span class="spacer"></span>
      <button class="btn ghost" onClick=${()=>u(null)}>Cancel</button>
      <button class="btn primary" disabled=${s||!n.name.trim()} onClick=${c}>${e?"Save":"Create"}</button>
    </div>
  </div>`}function ts(){let e=O(),[t,a]=b({...e.profile}),n=s=>r=>a(l=>({...l,[s]:r})),i=async()=>{try{let s=await w("/api/profile",{method:"PATCH",body:t});R({profile:s}),B("Profile saved","success"),se()}catch(s){S(s)}};return o`<div class="dialog-content">
    <div class="avatar-field"><${He} value=${t.avatar} onChange=${n("avatar")} name=${t.display_name||t.username} size=${88} label="Profile image" /></div>
    <${Q} label="Display name" value=${t.display_name} onInput=${n("display_name")} max=${40} hint="Characters call you by this name unless you pick a persona." />
    <${Q} label="Username" value=${t.username} onInput=${s=>n("username")(s.replace(/[^A-Za-z0-9_.-]/g,""))} max=${24} hint="Shown as the creator of your characters (@username)." />
    <${Q} label="Bio" multiline rows=${3} value=${t.bio} onInput=${n("bio")} max=${500} />
    <div class="dialog-actions"><button class="btn ghost" onClick=${se}>Cancel</button><button class="btn primary" onClick=${i}>Save</button></div>
  </div>`}function sa(){be({title:"Edit profile",render:ts})}function ln({tab:e}){let t=O(),a=t.characters.filter(c=>!c.builtin),n=t.characters.filter(c=>c.liked),i=t.profile.display_name||t.profile.username,s=a.reduce((c,p)=>c+(p.interactions||0),0),r=[["characters","Characters",a.length],["liked","Liked",n.length],["personas","Personas",t.personas.length]],l=c=>E(`/profile?tab=${c}`,{replace:!0}),u=()=>be({title:"Create a persona",render:()=>o`<${Ge} />`});return o`<div class="page profile-page">
    <header class="profile-head">
      <${H} src=${t.profile.avatar} name=${i} size=${96} />
      <div class="profile-name">${i}</div>
      <div class="muted">@${t.profile.username}</div>
      ${t.profile.bio&&o`<p class="profile-bio">${t.profile.bio}</p>`}
      <div class="profile-stats">
        <span><b>${a.length}</b> characters</span><span><b>${t.chats.filter(c=>c.turn_count).length}</b> chats</span>
        <span><b>${xe(s)}</b> interactions</span>
      </div>
      <div class="row gap center">
        <button class="btn ghost small" onClick=${sa}><${f} name="user-round-pen" size=${15} />Edit profile</button>
        <button class="btn ghost small" onClick=${()=>E("/settings")}><${f} name="settings" size=${15} />Settings</button>
      </div>
    </header>
    <div class="tabs" role="tablist">
      ${r.map(([c,p,h])=>o`<button role="tab" aria-selected=${e===c?"true":"false"} class=${C("tab",e===c&&"active")}
        onClick=${()=>l(c)}>${p} <span class="tab-count">${h}</span></button>`)}
    </div>
    ${e==="characters"&&o`<div class="card-grid">
      <a class="char-card create-card" href="/create" onClick=${c=>ae(c,"/create")}>
        <div class="create-card-icon"><${f} name="plus" size=${28} /></div>
        <div class="char-card-body"><div class="char-card-name">Create a character</div><div class="char-card-desc">Start from scratch, or import a character card.</div></div>
      </a>
      ${a.map(c=>o`<${me} key=${c.id} c=${c} />`)}
    </div>`}
    ${e==="liked"&&(n.length?o`<div class="card-grid">${n.map(c=>o`<${me} key=${c.id} c=${c} />`)}</div>`:o`<${ke} icon="heart" title="No liked characters yet" body="Tap Like in a chat's settings to save characters here." />`)}
    ${e==="personas"&&o`<div class="persona-list">
      <button class="persona-row create" onClick=${u}><span class="create-card-icon small"><${f} name="plus" size=${20} /></span>
        <span class="list-main"><span class="list-title">Create a persona</span><span class="list-sub">Personas let you be someone different in each chat.</span></span></button>
      ${t.personas.map(c=>o`<button class="persona-row" onClick=${()=>be({title:"Edit persona",render:()=>o`<${Ge} persona=${c} />`})}>
        <${H} src=${c.avatar} name=${c.name} size=${44} />
        <span class="list-main"><span class="list-title">${c.name} ${c.is_default&&o`<span class="tag">Default</span>`}</span>
          <span class="list-sub">${c.description||"No background yet"}</span></span>
        <${f} name="pencil" size=${16} />
      </button>`)}
    </div>`}
  </div>`}async function Oe(e,{fresh:t=!1,replace:a=!1}={}){if(!t){let n=D.chats.find(i=>(i.member_ids||[]).length===1&&i.member_ids[0]===e);if(n)return E(`/chat/${n.id}`,{replace:a})}return Ee(e,{replace:a})}async function Ee(e,{replace:t=!1,personaId:a}={}){try{let n=await w("/api/chats",{method:"POST",body:{character_id:e,persona_id:a}});await Z(),E(`/chat/${n.chat.id}`,{replace:t})}catch(n){S(n)}}function cn(e){let t=e.candidates||[];return t[Math.min(e.primary_idx||0,t.length-1)]||{content:"",reasoning:""}}function we(e,t){if(!e||!t)return e;let a=e.turns.some(n=>n.id===t.id)?e.turns.map(n=>n.id===t.id?t:n):[...e.turns,t].sort((n,i)=>n.seq-i.seq);return{...e,turns:a}}function dn(e,t){N(()=>{let a=e.current;a&&(a.style.height="auto",a.style.height=Math.min(a.scrollHeight,220)+"px")},[t])}var as=window.matchMedia&&window.matchMedia("(pointer: coarse)").matches,ns=["Boring","Repetitive","Bad memory","Too short","Too long","Not true","Out of character","Ends chat early"];function ss({value:e,reason:t,onRate:a}){let[n,i]=b(!1),s=e>0,r=e<0;return o`<div class="thumbs" role="group" aria-label="Rate this reply">
    <button type="button" class=${C("icon-btn small",s&&"on")} aria-pressed=${s?"true":"false"} aria-label="Good reply" title="Good reply"
      onClick=${()=>{i(!1),a(s?0:1)}}><${f} name="thumbs-up" size=${16} /></button>
    <button type="button" class=${C("icon-btn small",r&&"on")} aria-pressed=${r?"true":"false"} aria-label="Bad reply" title="Bad reply"
      onClick=${()=>{r?(a(0),i(!1)):(a(-1),i(!0))}}><${f} name="thumbs-down" size=${16} /></button>
    ${n&&o`<div class="reason-pop" role="dialog" aria-label="What was wrong?">
      <div class="reason-head"><span>What was wrong?</span>
        <button type="button" class="icon-btn small" aria-label="Close" onClick=${()=>i(!1)}><${f} name="x" size=${14} /></button></div>
      <div class="chips wrap">${ns.map(l=>o`<button type="button" class=${C("chip small",t===l&&"active")}
        onClick=${()=>{a(-1,l),i(!1)}}>${l}</button>`)}</div>
    </div>`}
  </div>`}function is({text:e,live:t,seconds:a}){let[n,i]=b(!1);if(!e&&!t)return null;let s=t&&!a?"Thinking…":`Thought${a?` for ${Math.max(1,Math.round(a))}s`:""}`;return o`<div class=${C("reasoning",(n||t)&&"open")}>
    <button type="button" class="reasoning-toggle" onClick=${()=>i(!n)} aria-expanded=${n?"true":"false"}>
      <${f} name="brain" size=${14} /><span>${s}</span><${f} name=${n?"chevron-up":"chevron-down"} size=${14} />
    </button>
    ${(n||t)&&o`<div class="reasoning-body">${e}</div>`}
  </div>`}var ia=class extends Pe{shouldComponentUpdate(t){let a=this.props;return a.turn!==t.turn||a.streaming!==t.streaming||a.isLast!==t.isLast||a.isLastChar!==t.isLastChar||a.editing!==t.editing||a.busy!==t.busy||a.speakingId!==t.speakingId||a.layout!==t.layout||a.showReasoning!==t.showReasoning||a.character!==t.character||a.userName!==t.userName}render({turn:t,character:a,userName:n,userAvatar:i,streaming:s,isLastChar:r,isLast:l,editing:u,busy:c,actions:p,speakingId:h,layout:d,showReasoning:m}){let g=t.author==="user",v=cn(t),k=s?s.content:v.content,T=s?s.reasoning:v.reasoning,x=(t.candidates||[]).length,L=Math.min(t.primary_idx||0,x-1),_=v.meta||{},I=g?n:a?a.name:"Character",z=s&&!s.content&&s.mode!=="continue",M=h===v.id,V=g?[{label:"Copy",icon:"copy",onClick:()=>Ct(k)},{label:"Edit",icon:"pencil",onClick:()=>p.edit(t,L),disabled:c},{label:"Rewind",icon:"rotate-ccw",onClick:()=>p.rewind(t),disabled:c||l},{label:t.pinned?"Unpin":"Pin",icon:t.pinned?"pin-off":"pin",onClick:()=>p.pin(t)},{label:"Start new chat from here",icon:"split",onClick:()=>p.branch(t)},"-",{label:"Delete",icon:"trash-2",danger:!0,onClick:()=>p.remove(t),disabled:c}]:[pe&&{label:M?"Stop voice":"Play voice",icon:M?"volume-x":"volume-2",onClick:()=>p.speak(v,a)},{label:"Copy",icon:"copy",onClick:()=>Ct(k)},{label:"Edit",icon:"pencil",onClick:()=>p.edit(t,L),disabled:c},r&&{label:"Keep writing this message",icon:"fast-forward",onClick:()=>p.cont(t),disabled:c},{label:"Rewind",icon:"rotate-ccw",onClick:()=>p.rewind(t),disabled:c||l},{label:t.pinned?"Unpin":"Pin",icon:t.pinned?"pin-off":"pin",onClick:()=>p.pin(t)},{label:"Start new chat from here",icon:"split",onClick:()=>p.branch(t)},"-",x>1&&{label:"Delete this version",icon:"x",onClick:()=>p.removeCandidate(t,L),disabled:c},{label:"Delete",icon:"trash-2",danger:!0,onClick:()=>p.remove(t),disabled:c}];return o`<div class=${C("msg",g?"user":"char",d==="stacked"&&"stacked",t.pinned&&"pinned")} id=${`turn-${t.id}`}>
      ${(!g||d==="stacked")&&o`<div class="msg-avatar">${g?o`<${H} src=${i} name=${n} size=${34} />`:o`<${H} src=${a&&a.avatar} name=${I} size=${34} />`}</div>`}
      <div class="msg-main">
        <div class="msg-head">
          <span class="msg-name">${I}</span>
          ${!g&&o`<span class="ai-badge">AI</span>`}
          ${t.pinned&&o`<span class="pin-badge" title="Pinned: always remembered"><${f} name="pin" size=${12} /></span>`}
          ${v.edited&&o`<span class="edited">(edited)</span>`}
        </div>
        ${!g&&m&&o`<${is} text=${T} live=${!!s&&!!T&&!s.content}
          seconds=${!s&&_.seconds&&T?_.seconds:0} />`}
        ${u?o`<${rs} initial=${u.text} onCancel=${p.cancelEdit}
              onSave=${(K,X)=>p.saveEdit(t,u.idx,K,X)} canRegen=${g&&l} />`:o`<div class="bubble">
              ${k?o`<div class="md" dangerouslySetInnerHTML=${{__html:St(k)}}></div>`:s?z&&T?o`<span class="muted small">Thinking…</span>`:o`<${Xa} />`:T?o`<span class="muted small">The reply ran out of room while thinking. Choose “Keep writing this message” in the message menu, or swipe for a new reply.</span>`:null}
              ${s&&k&&o`<span class="caret"></span>`}
            </div>`}
        ${!u&&o`<div class=${C("msg-foot",r&&!g&&"latest")}>
          ${!g&&r&&o`<div class="swipe" role="group" aria-label="Alternative replies">
            <button type="button" class="icon-btn small" aria-label="Previous reply" title="Previous reply" disabled=${c||L<=0}
              onClick=${()=>p.swipe(t,L-1)}><${f} name="chevron-left" size=${18} /></button>
            <span class="swipe-count" aria-live="polite">${L+1}/${x}</span>
            <button type="button" class="icon-btn small" aria-label=${L>=x-1?"Generate another reply":"Next reply"}
              title=${L>=x-1?"Generate another reply":"Next reply"} disabled=${c}
              onClick=${()=>L>=x-1?p.regenerate(t):p.swipe(t,L+1)}><${f} name="chevron-right" size=${18} /></button>
          </div>`}
          ${!g&&r&&!s&&o`<${ss} value=${v.rating||0} reason=${_.rating_reason}
            onRate=${(K,X)=>p.rate(t,L,K,X)} />`}
          <div class="msg-tools">
            ${!g&&pe&&o`<button type="button" class=${C("icon-btn small",M&&"on")} aria-label=${M?"Stop voice":"Play voice"}
              title=${M?"Stop voice":"Play voice"} onClick=${()=>p.speak(v,a)}>
              <${f} name=${M?"volume-x":"volume-2"} size=${16} /></button>`}
            <${De} items=${V} label="Message options" size=${16} buttonClass="icon-btn small" up=${l} />
          </div>
          ${!g&&_.tps&&o`<span class="msg-meta" title=${`${_.tokens} tokens in ${_.seconds}s`}>${_.tps} tok/s</span>`}
          ${!g&&l&&!s&&!c&&o`<button type="button" class="chip small continue-chip" onClick=${p.goOn}
            title=${`Let ${I} keep going without a reply from you`}>Continue<${f} name="arrow-right" size=${14} /></button>`}
        </div>`}
      </div>
    </div>`}};function rs({initial:e,onCancel:t,onSave:a,canRegen:n}){let[i,s]=b(e),r=j();return dn(r,i),N(()=>{ge(r.current),r.current.setSelectionRange(i.length,i.length)},[]),o`<div class="msg-editor">
    <textarea ref=${r} class="input" value=${i} onInput=${l=>s(l.target.value)}
      onKeyDown=${l=>{l.key==="Escape"&&t(),l.key==="Enter"&&(l.ctrlKey||l.metaKey)&&a(i,!1)}}></textarea>
    <div class="msg-editor-actions">
      <button class="btn ghost small" onClick=${t}>Cancel</button>
      ${n&&o`<button class="btn ghost small" disabled=${!i.trim()} onClick=${()=>a(i,!0)}>Save & regenerate</button>`}
      <button class="btn primary small" disabled=${!i.trim()} onClick=${()=>a(i,!1)}>Save</button>
    </div>
  </div>`}function os({background:e,dim:t,children:a}){let n=xt(e||""),i=n?`--chat-bg:url("${n}");--chat-dim:${t}`:"";return o`<div class="chat-col" style=${i} data-bg=${n?"1":"0"}>${a}</div>`}function pn({chatId:e}){let t=O(),[a,n]=b(null),[i,s]=b(null),[r,l]=b(null),[u,c]=b(null),[p,h]=b(null),[d,m]=b(""),[g,v]=b(!1),[k,T]=b(null),[x,L]=b(!1),_=j(null),I=j(),z=j(!0),M=j(),V=j(null),K=j(0),X=j(!1),he=j(null),da=j(!1);he.current=a,da.current=g;let $e=!!r;dn(M,d);let Ke=Wt(async()=>{try{let $=await w(`/api/chats/${e}`);return n($),$}catch($){return s($.message),null}},[e]),Mn=()=>{K.current=0,V.current&&l({...V.current})},Ue=async($,{body:y,method:P="POST"}={})=>{let te=new AbortController;_.current=te;let q=null,U=null;try{await Ga($,{body:y,method:P,signal:te.signal,onEvent:(Y,ne)=>{if(Y==="start"){let ve=ne.generation;q={id:ve.id,turnId:ve.turn_id,candidateId:ve.candidate_id,mode:ve.mode,content:ve.content||"",reasoning:ve.reasoning||""},V.current=q,(ne.user_turn||ne.turn)&&n(Hn=>we(we(Hn,ne.user_turn),ne.turn)),z.current=!0,l({...q})}else Y==="delta"&&q?(ne.content&&(q.content+=ne.content),ne.reasoning&&(q.reasoning+=ne.reasoning),q.mode==="impersonate"?m(q.content):K.current||(K.current=requestAnimationFrame(Mn))):(Y==="done"||Y==="error")&&(U=ne,q&&q.mode==="impersonate"&&m((ne.content||q.content).trim()),ne.turn&&n(ve=>we(ve,ne.turn)),Y==="error"&&S(ne.error||"Generation failed"))}})}catch(Y){Y.name!=="AbortError"&&S(Y)}finally{K.current&&cancelAnimationFrame(K.current),K.current=0,_.current=null,V.current=null,l(null)}if((!U||!U.turn||U.error||q&&q.mode!=="impersonate"&&!U.candidate)&&await Ke(),Z(),U&&U.candidate&&!U.error&&(oe(),(D.prefs.autoplay_voice||da.current)&&U.candidate.content)){let Y=he.current&&he.current.characters||[],ne=Y.find(ve=>ve.id===(U.turn||{}).character_id)||Y[0]||null;await ma(U.candidate,ne)}return U},Lt=async()=>{let $=V.current;$&&await w(`/api/generations/${$.id}/stop`,{method:"POST"}).catch(()=>{}),X.current=!1,L(!1)};N(()=>{let $=!1;return(async()=>{let y=await Ke();!y||$||(y.active_generation?Ue(`/api/generations/${y.active_generation.id}/events`,{method:"GET"}):!y.turns.length&&y.characters.length===1&&y.characters[0].dynamic_greeting&&D.status.ready&&Ue(`/api/chats/${e}/greet`,{body:{}}))})(),()=>{$=!0,_.current&&_.current.abort(),rt(),ot()}},[e]);let[pa,ua]=b(!0),ha=j(0);jt(()=>{let $=I.current;$&&z.current&&($.scrollTop=$.scrollHeight)});let xn=()=>{let $=I.current;$.scrollHeight-$.scrollTop-$.clientHeight<120?z.current=!0:$.scrollTop<ha.current-2&&(z.current=!1),ha.current=$.scrollTop,z.current!==pa&&ua(z.current)},Sn=()=>{let $=I.current;z.current=!0,ua(!0),$&&$.scrollTo({top:$.scrollHeight,behavior:"smooth"})};N(()=>Le("keydown",$=>{let y=$.composedPath&&$.composedPath()[0]||$.target;if($e||p||D.modal||u||y&&y.closest&&y.closest("input, textarea, select, [contenteditable]")&&y!==M.current||y===M.current&&d||$.key!=="ArrowLeft"&&$.key!=="ArrowRight")return;let P=a&&[...a.turns].reverse().find(q=>q.author==="char");if(!P||a.turns[a.turns.length-1].id!==P.id)return;let te=P.primary_idx;$.preventDefault(),$.key==="ArrowLeft"&&te>0&&lt.swipe(P,te-1),$.key==="ArrowRight"&&(te>=P.candidates.length-1?lt.regenerate(P):lt.swipe(P,te+1))}));let ze=async($,y)=>{let P=($!==void 0?$:d).trim();return $e?null:D.status.ready?($===void 0&&m(""),z.current=!0,Ue(`/api/chats/${e}/messages`,{body:{text:P,speaker_id:y}})):(B("The model is still loading. Please wait a moment.","error"),null)},ma=async($,y)=>{if(on($.id)){rt(),T(null);return}T($.id),await it($.content,y&&y.voice||{},$.id),T(P=>P===$.id?null:P)},lt={speak:ma,swipe:async($,y)=>{n(P=>we(P,{...$,primary_idx:y}));try{await w(`/api/turns/${$.id}`,{method:"PATCH",body:{primary_idx:y}})}catch(P){S(P),Ke()}},regenerate:$=>{if(!D.status.ready)return B("The model is still loading.","error");Ue(`/api/turns/${$.id}/regenerate`)},cont:$=>{if(!D.status.ready)return B("The model is still loading.","error");Ue(`/api/turns/${$.id}/continue`)},goOn:()=>ze(""),rate:async($,y,P,te)=>{let q={...$,candidates:$.candidates.map((U,Y)=>Y===y?{...U,rating:P,meta:{...U.meta||{},rating_reason:te||""}}:U)};n(U=>we(U,q));try{let U=await w(`/api/turns/${$.id}/rate`,{method:"POST",body:{candidate_idx:y,rating:P,reason:te||""}});n(Y=>we(Y,U)),te&&B("Thanks for the feedback")}catch(U){S(U),Ke()}},pin:async $=>{try{let y=await w(`/api/turns/${$.id}/pin`,{method:"POST",body:{pinned:!$.pinned}});n(P=>we(P,y)),B(y.pinned?"Pinned. The character will always remember this message.":"Unpinned")}catch(y){S(y)}},edit:($,y)=>h({turnId:$.id,idx:y,text:$.candidates[y].content}),cancelEdit:()=>h(null),saveEdit:async($,y,P,te)=>{try{let q=await w(`/api/turns/${$.id}`,{method:"PATCH",body:{content:P,candidate_idx:y}});if(n(U=>we(U,q)),h(null),te){let U=await w(`/api/turns/${$.id}/rewind`,{method:"POST"});n(U),ze("",void 0)}}catch(q){S(q)}},rewind:async $=>{if(await re({title:"Rewind to this message?",body:"Every message after this one will be deleted. This cannot be undone.",confirm:"Rewind",danger:!0}))try{let y=await w(`/api/turns/${$.id}/rewind`,{method:"POST"});n(y),B(`Rewound: ${Ve(y.deleted,"message")} removed`)}catch(y){S(y)}},remove:async $=>{try{n(await w(`/api/turns/${$.id}`,{method:"DELETE"})),Z()}catch(y){S(y)}},removeCandidate:async($,y)=>{try{n(await w(`/api/turns/${$.id}/candidates/${y}`,{method:"DELETE"}))}catch(P){S(P)}},branch:async $=>{try{let y=await w(`/api/turns/${$.id}/branch`,{method:"POST"});await Z(),E(`/chat/${y.chat.id}`),B("Started a new chat from this point")}catch(y){S(y)}}},Tn=()=>{if(!D.status.ready)return B("The model is still loading.","error");Ue(`/api/chats/${e}/impersonate`)},En=()=>{let $=M.current;if(!$)return;let y=$.selectionStart??d.length,P=$.selectionEnd??d.length,te=`${d.slice(0,y)}*${d.slice(y,P)}*${d.slice(P)}`;m(te),requestAnimationFrame(()=>{ge($);let q=y===P?y+1:P+2;$.setSelectionRange(q,q)})},zn=async()=>{X.current=!0,L(!0);let $=0;for(;X.current&&$++<20;){let y=he.current,P=y&&y.characters||[],te=y&&[...y.turns].reverse().find(Y=>Y.author==="char"),q=P.length>1?P[(P.findIndex(Y=>Y.id===(te||{}).character_id)+1)%P.length]:P[0],U=await ze("",q&&q.id);if(!U||U.error)break;await new Promise(Y=>setTimeout(Y,400))}X.current=!1,L(!1)};if(i)return o`<div class="page-center"><${ke} icon="triangle-alert" title="Chat not found" body=${i}
    action=${o`<button class="btn primary" onClick=${()=>E("/")}>Go home</button>`} /></div>`;if(!a)return o`<div class="page-center"><${ee} size=${28} /></div>`;let{chat:Be,characters:fe,persona:ct,turns:Ye}=a,ie=fe[0]||{name:"Character"},Ce=fe.length>1,Pn=Object.fromEntries(fe.map($=>[$.id,$])),An=ct?ct.name:t.profile.display_name||(t.profile.username!=="user"?t.profile.username:"You"),Ln=ct?ct.avatar:t.profile.avatar,Rn=(()=>{for(let $=Ye.length-1;$>=0;$--)if(Ye[$].author==="char")return $;return-1})(),In=t.prefs.chat_layout||"classic",Dn=(Be.settings&&Be.settings.background_dim)??.55,$a=Be.title||(Ce?fe.map($=>$.name).join(", "):ie.name),Je=t.status.ready;return o`<div class=${C("chat-page",u&&"panel-open")}>
    <${os} background=${Be.background} dim=${Dn}>
      <header class="chat-head">
        <button class="chat-head-who" onClick=${()=>c("main")} aria-label="Open chat menu">
          ${Ce?o`<span class="avatar-stack">${fe.slice(0,3).map($=>o`<${H} src=${$.avatar} name=${$.name} size=${30} />`)}
              ${fe.length>3&&o`<span class="avatar-more">+${fe.length-3}</span>`}</span>`:o`<${H} src=${ie.avatar} name=${ie.name} size=${36} />`}
          <span class="chat-head-text">
            <span class="chat-head-name">${$a}</span>
            <span class="chat-head-sub">${Ce?`${fe.length} characters`:`By @${ie.creator||"you"}`}</span>
          </span>
        </button>
        <div class="chat-head-actions">
          <button class="icon-btn" title="Memory" aria-label="Memory" onClick=${()=>c(u==="memory"?null:"memory")}>
            <${f} name="notebook-pen" size=${19} /></button>
          ${pe&&o`<button class="icon-btn" title="Voice call" aria-label="Voice call" onClick=${()=>v(!0)} disabled=${!Je}>
            <${f} name="phone" size=${19} /></button>`}
          <button class="icon-btn" title="Chat menu" aria-label="Chat menu" onClick=${()=>c(u&&u!=="memory"?null:"main")}>
            <${f} name="ellipsis" size=${20} /></button>
        </div>
      </header>

      <div class="messages" ref=${I} onScroll=${xn} role="log" aria-live="polite" aria-label="Messages">
        <div class="messages-inner">
          <div class="chat-intro">
            ${Ce?o`<div class="avatar-stack big">${fe.map($=>o`<${H} src=${$.avatar} name=${$.name} size=${64} />`)}</div>`:o`<${H} src=${ie.avatar} name=${ie.name} size=${72} />`}
            <div class="chat-intro-name">${$a}</div>
            ${!Ce&&ie.tagline&&o`<div class="chat-intro-tagline">${ie.tagline}</div>`}
            <div class="chat-intro-by">${Ce?"Group chat":o`By <a href=${`/character/${ie.id}`} onClick=${$=>ae($,`/character/${ie.id}`)}>@${ie.creator||"you"}</a>`}</div>
            ${Be.scenario&&o`<div class="chat-intro-scenario"><${f} name="theater" size=${14} /> ${Be.scenario}</div>`}
          </div>
          ${Ye.map(($,y)=>o`<${ia} key=${$.id} turn=${$} character=${Pn[$.character_id]||ie}
            userName=${An} userAvatar=${Ln} layout=${In} showReasoning=${t.prefs.show_reasoning!==!1}
            streaming=${r&&r.turnId===$.id&&r.mode!=="impersonate"?r:null}
            isLastChar=${y===Rn} isLast=${y===Ye.length-1} busy=${$e}
            editing=${p&&p.turnId===$.id?p:null} actions=${lt} speakingId=${k} />`)}
          ${!Ye.length&&!r&&o`<div class="chat-empty muted">Say hello to start the conversation.</div>`}
        </div>
      </div>
      <footer class="composer-wrap">
        ${!pa&&o`<button class="jump-btn" aria-label="Jump to latest message" title="Jump to latest" onClick=${Sn}>
          <${f} name="chevron-down" size=${20} /></button>`}
        ${!Je&&o`<div class="banner"><${ee} size=${14} /> The model is loading. You can type now and send once it's ready.</div>`}
        ${Ce&&o`<div class="group-bar">
          <span class="muted small">Respond as:</span>
          ${fe.map($=>o`<button class="chip small" disabled=${$e||!Je} title=${`Let ${$.name} respond`}
            onClick=${()=>ze(void 0,$.id)}><${H} src=${$.avatar} name=${$.name} size=${18} />${$.name.split(" ")[0]}</button>`)}
          ${x?o`<button class="chip small active" onClick=${Lt}><${f} name="pause" size=${14} />Stop</button>`:o`<button class="chip small" disabled=${$e||!Je} onClick=${zn} title="Characters keep talking to each other">
              <${f} name="play" size=${14} />Auto</button>`}
        </div>`}
        <div class="composer">
          <textarea ref=${M} rows="1" class="composer-input" value=${d} placeholder=${`Message ${Ce?"the group":ie.name}...`}
            aria-label="Message" onInput=${$=>m($.target.value)}
            onKeyDown=${$=>{$.key==="Enter"&&!$.shiftKey&&!$.isComposing&&t.prefs.enter_to_send!==!1&&!as&&($.preventDefault(),!$e&&d.trim()&&ze())}}></textarea>
          <div class="composer-actions">
            <button class="icon-btn" title="Add an action: *like this*" aria-label="Insert action asterisks" onClick=${En}>
              <${f} name="asterisk" size=${18} /></button>
            <button class="icon-btn" title="Suggest a reply for me" aria-label="Suggest a reply" disabled=${$e||!Je} onClick=${Tn}>
              <${f} name="wand-sparkles" size=${18} /></button>
            ${$e?o`<button class="send-btn stop" title="Stop" aria-label="Stop generating" onClick=${Lt}><${f} name="square" size=${14} fill="currentColor" /></button>`:o`<button class="send-btn" title="Send" aria-label="Send message" disabled=${!d.trim()} onClick=${()=>ze()}><${f} name="arrow-up" size=${18} stroke=${2.5} /></button>`}
          </div>
        </div>
        <div class="disclaimer">This is an AI character, not a real person. Treat everything it says as fiction.</div>
      </footer>
    <//>

    <${ls} view=${u} setView=${c} bundle=${a} setBundle=${n} reload=${Ke} busy=${$e} />
    ${g&&o`<${ys} character=${ie} onClose=${()=>{v(!1),rt(),ot()}}
      send=${ze} busy=${$e} gen=${r} stop=${Lt} />`}
  </div>`}function ue({icon:e,label:t,value:a,onClick:n,danger:i}){return o`<button type="button" class=${C("panel-item",i&&"danger")} onClick=${n}>
    <${f} name=${e} size=${19} /><span class="panel-item-label">${t}</span>
    ${a!==void 0&&o`<span class="panel-item-value">${a}</span>`}
    ${!i&&o`<${f} name="chevron-right" size=${16} class="panel-item-arrow" />`}
  </button>`}function ls({view:e,setView:t,bundle:a,setBundle:n,reload:i,busy:s}){let r=O(),{chat:l,characters:u,persona:c,turns:p}=a,h=u[0]||{},d=u.length>1,m=async(M,V)=>{try{let K=await w(`/api/chats/${l.id}`,{method:"PATCH",body:M});return n(K),V&&B(V),Z(),K}catch(K){return S(K),null}},g={main:d?"Group chat":"Chat",history:"History",pinned:"Pinned",persona:"Persona",memory:"Memory",style:"Style",voice:"Voice",customize:"Customize",generation:"Generation settings",members:"Characters",scenario:"Scenario"},v=e&&e!=="main"?()=>t("main"):null,k=p.filter(M=>M.pinned).length,T=r.styles[l.style]||{label:"Balanced"},x=async()=>{if(d){let M=await w("/api/chats",{method:"POST",body:{character_ids:l.member_ids,persona_id:l.persona_id,style:l.style}});await Z(),E(`/chat/${M.chat.id}`)}else Ee(h.id,{personaId:l.persona_id})},L=async()=>{if(await re({title:"Delete this chat?",body:"The conversation will be permanently deleted.",confirm:"Delete",danger:!0}))try{await w(`/api/chats/${l.id}`,{method:"DELETE"}),await Z(),E("/")}catch(M){S(M)}},_=async()=>{try{await w(`/api/characters/${h.id}/like`,{method:"POST",body:{liked:!h.liked}}),await oe(),await i()}catch(M){S(M)}},I=()=>be({title:"Share",size:"small",render:()=>o`<div class="dialog-content share-list">
      ${!d&&o`<button class="panel-item" onClick=${()=>ce(`/api/characters/${h.id}/export?format=json`)}>
        <${f} name="file-json" size=${19} /><span class="panel-item-label">Download character card (JSON)</span></button>`}
      ${!d&&h.avatar&&h.avatar.endsWith(".png")&&o`<button class="panel-item" onClick=${()=>ce(`/api/characters/${h.id}/export?format=png`)}>
        <${f} name="image" size=${19} /><span class="panel-item-label">Download character card (PNG)</span></button>`}
      <button class="panel-item" onClick=${()=>ce(`/api/chats/${l.id}/export?format=txt`)}>
        <${f} name="download" size=${19} /><span class="panel-item-label">Download chat as text</span></button>
      <button class="panel-item" onClick=${()=>ce(`/api/chats/${l.id}/export?format=md`)}>
        <${f} name="download" size=${19} /><span class="panel-item-label">Download chat as Markdown</span></button>
      <button class="panel-item" onClick=${()=>ce(`/api/chats/${l.id}/export?format=json`)}>
        <${f} name="file-json" size=${19} /><span class="panel-item-label">Download chat as JSON</span></button>
      ${!A.embedded&&o`<button class="panel-item" onClick=${()=>{Ct(location.href),se()}}>
        <${f} name="link" size=${19} /><span class="panel-item-label">Copy link to this chat</span></button>`}
    </div>`}),z=null;return e==="main"?z=o`<div class="panel">
      ${d?o`<div class="panel-hero">
          <div class="avatar-stack big">${u.map(M=>o`<${H} src=${M.avatar} name=${M.name} size=${56} />`)}</div>
          <div class="panel-hero-name">${l.title||u.map(M=>M.name).join(", ")}</div>
          <div class="muted small">${u.length} characters</div>
        </div>`:o`<div class="panel-hero">
          <${H} src=${h.avatar} name=${h.name} size=${80} />
          <div class="panel-hero-name">${h.name}</div>
          <div class="muted small">By @${h.creator||"you"}</div>
          ${h.tagline&&o`<div class="panel-hero-tagline">${h.tagline}</div>`}
          <div class="panel-hero-stats"><${f} name="message-circle" size=${14} />${xe(h.interactions)}</div>
          <div class="panel-hero-actions">
            <button class=${C("btn small",h.liked?"primary":"ghost")} onClick=${_}>
              <${f} name="heart" size=${15} fill=${h.liked?"currentColor":"none"} />${h.liked?"Liked":"Like"}</button>
            <button class="btn small ghost" onClick=${I}><${f} name="share-2" size=${15} />Share</button>
            <button class="btn small ghost" onClick=${()=>E(`/edit/${h.id}`)}><${f} name="pencil" size=${15} />Edit</button>
          </div>
        </div>`}
      <div class="panel-list">
        <${ue} icon="message-square-plus" label="New chat" onClick=${x} />
        <${ue} icon="history" label="History" onClick=${()=>t("history")} />
        <div class="panel-sep"></div>
        <${ue} icon="notebook-pen" label="Memory" value=${l.memory?"Notes saved":""} onClick=${()=>t("memory")} />
        <${ue} icon="pin" label="Pinned" value=${k||""} onClick=${()=>t("pinned")} />
        <${ue} icon="circle-user-round" label="Persona" value=${c?c.name:"None"} onClick=${()=>t("persona")} />
        ${pe&&o`<${ue} icon="audio-lines" label="Voice" value=${h.voice&&h.voice.name?h.voice.name.split(" ")[0]:"Default"} onClick=${()=>t("voice")} />`}
        <${ue} icon="sparkles" label="Style" value=${T.label} onClick=${()=>t("style")} />
        <${ue} icon="palette" label="Customize" onClick=${()=>t("customize")} />
        <div class="panel-sep"></div>
        <${ue} icon="theater" label="Scenario" value=${l.scenario?"On":""} onClick=${()=>t("scenario")} />
        ${d&&o`<${ue} icon="users" label="Characters" value=${u.length} onClick=${()=>t("members")} />`}
        <${ue} icon="sliders-horizontal" label="Generation settings" onClick=${()=>t("generation")} />
        ${d&&o`<${ue} icon="share-2" label="Export chat" onClick=${I} />`}
        <div class="panel-sep"></div>
        <button type="button" class="panel-item danger" onClick=${L}><${f} name="trash-2" size=${19} /><span class="panel-item-label">Delete chat</span></button>
      </div>
    </div>`:e==="history"?z=o`<${$s} chat=${l} main=${h} group=${d} newChat=${x} />`:e==="pinned"?z=o`<div class="panel">
      <p class="muted small">Pinned messages are always part of what the character remembers, even in very long chats.</p>
      <${un} turns=${p} characters=${u} main=${h} setBundle=${n} />
    </div>`:e==="persona"?z=o`<${vs} chat=${l} patchChat=${m} />`:e==="memory"?z=o`<${ps} chat=${l} turns=${p} characters=${u} main=${h} patchChat=${m} setBundle=${n} setView=${t} />`:e==="scenario"?z=o`<${ms} key="scenario" initial=${l.scenario} max=${r.limits.scenario||4e3} rows=${8}
      hint="Set the scene for this chat: where and when it takes place, what is happening, and who everyone is."
      placeholder="e.g. A stormy night at a mountain inn. The pass is closed and a stranger has just arrived soaked to the bone."
      onSave=${M=>m({scenario:M},"Scenario saved")} />`:e==="style"?z=o`<div class="panel">
      <p class="muted small">Choose how ${d?"characters reply":`${h.name} replies`} in this chat.</p>
      <div class="radio-cards">
        ${Object.entries(r.styles).map(([M,V])=>o`<button type="button" class=${C("radio-card",l.style===M&&"active")}
          aria-pressed=${l.style===M?"true":"false"} onClick=${()=>m({style:M},`Style: ${V.label}`)}>
          <span class="radio-dot"></span><span><span class="radio-title">${V.label}</span><span class="radio-desc">${V.description}</span></span>
        </button>`)}
      </div>
      <button class="link-btn" onClick=${()=>t("generation")}>Advanced generation settings</button>
    </div>`:e==="voice"?z=o`<${bs} character=${h} reload=${i} />`:e==="customize"?z=o`<div class="panel">
      <p class="muted small">Set a background image for this chat.</p>
      <${hs} src=${l.background} />
      <div class="row gap">
        <${He} value=${l.background} name="Background" size=${56} round=${!1} label="Choose background"
          onChange=${M=>m({background:M},M?"Background updated":"Background removed")} />
      </div>
      ${l.background&&o`<${G} label="Dim background" min=${0} max=${.9} step=${.05}
        value=${(l.settings&&l.settings.background_dim)??.55} format=${M=>`${Math.round(M*100)}%`}
        onChange=${M=>m({settings:{background_dim:M}})} />`}
      <div class="divider"></div>
      <p class="muted small">Message layout (all chats)</p>
      <div class="radio-cards">
        ${[["classic","Classic","Your messages on the right in a bubble"],["stacked","Stacked","Everyone on the left with avatars"]].map(([M,V,K])=>o`
          <button type="button" class=${C("radio-card",(r.prefs.chat_layout||"classic")===M&&"active")} onClick=${()=>de({chat_layout:M})}>
            <span class="radio-dot"></span><span><span class="radio-title">${V}</span><span class="radio-desc">${K}</span></span></button>`)}
      </div>
    </div>`:e==="generation"?z=o`<${gs} chat=${l} patchChat=${m} />`:e==="members"&&(z=o`<${_s} chat=${l} characters=${u} patchChat=${m} />`),o`<${en} open=${!!e} onClose=${()=>t(null)} title=${g[e]||""} back=${v}>${z}<//>`}function un({turns:e,characters:t,main:a,setBundle:n}){let i=e.filter(r=>r.pinned),s=async r=>{try{let l=await w(`/api/turns/${r.id}/pin`,{method:"POST",body:{pinned:!1}});n(u=>we(u,l))}catch(l){S(l)}};return i.length?o`<div class="pinned-list">${i.map(r=>o`<div class="pinned-item" key=${r.id}>
    <button class="pinned-text" title="Show in chat"
      onClick=${()=>ja(Va(`turn-${r.id}`))}>
      <span class="pinned-who">${r.author==="user"?"You":(t.find(l=>l.id===r.character_id)||a).name}</span>
      ${Se(cn(r).content).slice(0,220)}</button>
    <button class="icon-btn small" aria-label="Unpin" title="Unpin" onClick=${()=>s(r)}><${f} name="pin-off" size=${16} /></button>
  </div>`)}</div>`:o`<${ke} icon="pin" title="No pinned messages" body="Open a message's menu and choose Pin to keep it in the character's memory." />`}var cs=[["setup","Character and instructions"],["notes","Story notes and scenario"],["pinned","Pinned messages"],["messages","Recent messages"]];function ds({ctx:e}){if(!e)return o`<div class="usage-loading"><${ee} size=${18} /></div>`;let t=Math.max(e.context_size||1,1),a=u=>Number(u||0).toLocaleString(),n=cs.map(([u,c],p)=>({k:u,label:c,n:(e.parts||{})[u]||0,slot:p+1})),i=n.reduce((u,c)=>u+c.n,0),s=u=>`${Math.max(0,Math.min(100,u/t*100)).toFixed(2)}%`,r=u=>`${Math.round(u/t*100)}%`,l=`Memory usage: ${a(i)} of ${a(t)} tokens. `+n.map(u=>`${u.label} ${a(u.n)}`).join(", ")+`. ${a(e.reserved)} kept free for the reply.`;return o`<div class="usage">
    <div class="usage-bar" role="img" aria-label=${l}>
      ${n.filter(u=>u.n>0).map(u=>o`<span class=${`usage-seg s${u.slot}`} style=${`width:${s(u.n)}`}
        title=${`${u.label}: ${a(u.n)} tokens (${r(u.n)})`}></span>`)}
    </div>
    <ul class="usage-list">
      ${n.map(u=>o`<li><span class=${`usage-swatch s${u.slot}`}></span><span class="usage-name">${u.label}</span>
        <span class="usage-num">${a(u.n)}</span></li>`)}
      <li class="usage-free"><span class="usage-swatch track"></span><span class="usage-name">Kept free for the reply</span>
        <span class="usage-num">${a(e.reserved)}</span></li>
    </ul>
    <p class="muted small">${a(i)} of ${a(t)} tokens used${e.exact?"":" (estimated)"}.
      ${e.dropped>0?` The oldest ${Ve(e.dropped,"message")} no longer fit. Pin messages or add story notes to keep what matters.`:" The whole conversation fits."}</p>
  </div>`}function ps({chat:e,turns:t,characters:a,main:n,patchChat:i,setBundle:s}){let l=O().limits.memory||2e3,[u,c]=b(e.memory||""),[p,h]=b(null),d=t.filter(v=>v.pinned).map(v=>v.id).join(",");N(()=>{c(e.memory||"")},[e.id,e.memory]),N(()=>{let v=!0;return w(`/api/chats/${e.id}/context`).then(k=>{v&&h(k)}).catch(()=>{v&&h(null)}),()=>{v=!1}},[e.id,e.memory,e.scenario,e.persona_id,t.length,d]);let m=u!==(e.memory||""),g=us(a)?"the characters":n.name||"the character";return o`<div class="panel memory-view">
    <section class="mem-section">
      <div class="mem-head"><span class="mem-title">Story notes</span>
        <span class=${C("counter",u.length>l&&"over")}>${u.length.toLocaleString()}/${l.toLocaleString()}</span></div>
      <p class="muted small">Things ${g} should always remember in this chat: names, relationships, events, preferences.</p>
      <textarea class="input" rows=${7} maxLength=${l} value=${u} aria-label="Story notes"
        placeholder=${`e.g. ${n.name||"The character"} and I met at the harbor. My sister is named Lea. We promised to find the lost map.`}
        onInput=${v=>c(v.target.value)}></textarea>
      <div class="row end gap">
        ${m&&o`<button class="btn ghost small" onClick=${()=>c(e.memory||"")}>Reset</button>`}
        <button class="btn primary small" disabled=${!m} onClick=${()=>i({memory:u.trim()},"Story notes saved")}>Save</button>
      </div>
    </section>
    <section class="mem-section">
      <div class="mem-head"><span class="mem-title">Pinned messages</span></div>
      <${un} turns=${t} characters=${a} main=${n} setBundle=${s} />
    </section>
    <section class="mem-section">
      <div class="mem-head"><span class="mem-title">Memory usage</span></div>
      <${ds} ctx=${p} />
    </section>
  </div>`}function us(e){return(e||[]).length>1}function hs({src:e}){let t=xt(e||"");return o`<div class="bg-preview" style=${t?`background-image:url("${t}")`:""}>
    ${!e&&o`<span class="muted small">No background</span>`}
  </div>`}function ms({initial:e,max:t,rows:a,hint:n,placeholder:i,onSave:s}){let[r,l]=b(e||""),u=r!==(e||"");return o`<div class="panel">
    <p class="muted small">${n}</p>
    <label class="field">
      <span class="field-head"><span class="field-label"></span><span class=${C("counter",r.length>t&&"over")}>${r.length}/${t}</span></span>
      <textarea class="input" rows=${a} maxLength=${t} value=${r} placeholder=${i} onInput=${c=>l(c.target.value)}></textarea>
    </label>
    <div class="row end gap">
      ${u&&o`<button class="btn ghost small" onClick=${()=>l(e||"")}>Reset</button>`}
      <button class="btn primary small" disabled=${!u} onClick=${()=>s(r)}>Save</button>
    </div>
  </div>`}function $s({chat:e,main:t,group:a,newChat:n}){let[i,s]=b(null),r=()=>w(`/api/chats?character_id=${encodeURIComponent(t.id)}`).then(s).catch(S);N(r,[e.id]);let l=async p=>{await re({title:"Delete this chat?",confirm:"Delete",danger:!0})&&(await w(`/api/chats/${p.id}`,{method:"DELETE"}).catch(S),await Z(),p.id===e.id?E("/"):r())},u=p=>be({title:"Rename chat",size:"small",render:()=>o`<${fs} initial=${p.title||""} onSave=${async h=>{try{await w(`/api/chats/${p.id}`,{method:"PATCH",body:{title:h}}),se(),await Z(),r()}catch(d){S(d)}}} />`});if(!i)return o`<div class="panel center"><${ee} /></div>`;let c=a?i.filter(p=>p.member_ids.length>1):i.filter(p=>p.member_ids.length===1);return o`<div class="panel">
    <button class="btn primary wide" onClick=${n}><${f} name="message-square-plus" size=${16} />New chat</button>
    <div class="list">
      ${c.map(p=>o`<div class=${C("list-row",p.id===e.id&&"active")} key=${p.id}>
        <a class="list-main" href=${`/chat/${p.id}`} onClick=${h=>ae(h,`/chat/${p.id}`)}>
          <span class="list-title">${p.title||je(p.updated_at)} ${p.id===e.id?o`<span class="tag">Current</span>`:""}</span>
          <span class="list-sub">${Se(p.last_message||"").slice(0,120)||"No messages yet"}</span>
          <span class="list-meta">${Ve(p.turn_count,"message")} · ${new Date(p.updated_at*1e3).toLocaleString()}</span>
        </a>
        <${De} label="Chat options" icon="ellipsis" items=${[{label:"Rename",icon:"pencil",onClick:()=>u(p)},{label:"Delete",icon:"trash-2",danger:!0,onClick:()=>l(p)}]} />
      </div>`)}
    </div>
  </div>`}function fs({initial:e,onSave:t}){let[a,n]=b(e),i=j(null);return N(()=>{ge(i.current)},[]),o`<form class="dialog-content" onSubmit=${s=>{s.preventDefault(),t(a.trim())}}>
    <input ref=${i} class="input" maxLength=${80} value=${a} placeholder="Chat name" aria-label="Chat name"
      onInput=${s=>n(s.target.value)} />
    <div class="row end gap"><button type="button" class="btn ghost small" onClick=${se}>Cancel</button>
      <button type="submit" class="btn primary small">Save</button></div>
  </form>`}function vs({chat:e,patchChat:t}){let a=O(),[n,i]=b(null);if(n)return o`<div class="panel"><${Ge} persona=${n==="new"?null:n}
      onDone=${async r=>{i(null),await Re(),r&&n==="new"&&t({persona_id:r.id},`Persona: ${r.name}`)}} /></div>`;let s=[{id:null,name:"No persona",description:`Use your profile name (${a.profile.display_name||a.profile.username})`},...a.personas];return o`<div class="panel">
    <p class="muted small">A persona tells the character who you are in this chat.</p>
    <div class="radio-cards">
      ${s.map(r=>o`<div class=${C("radio-card",(e.persona_id||null)===r.id&&"active")}>
        <button type="button" class="radio-card-main" onClick=${()=>t({persona_id:r.id},r.id?`Persona: ${r.name}`:"Persona removed")}>
          <span class="radio-dot"></span>
          ${r.id?o`<${H} src=${r.avatar} name=${r.name} size=${32} />`:null}
          <span><span class="radio-title">${r.name}${r.is_default?o` <span class="tag">Default</span>`:""}</span>
            <span class="radio-desc">${(r.description||"").slice(0,120)}</span></span>
        </button>
        ${r.id&&o`<button class="icon-btn small" aria-label="Edit persona" onClick=${()=>i(r)}><${f} name="pencil" size=${15} /></button>`}
      </div>`)}
    </div>
    <button class="btn ghost wide" onClick=${()=>i("new")}><${f} name="plus" size=${16} />Create a persona</button>
  </div>`}function gs({chat:e,patchChat:t}){let a=O(),n=e.settings&&e.settings.gen||{},i=(a.styles[e.style]||{}).params||{},s={...a.gen,...i},[r,l]=b({...s,...n}),u=h=>d=>l(m=>({...m,[h]:d})),c=()=>{let h={};for(let d of["temperature","min_p","top_p","top_k","repetition_penalty","max_tokens","reasoning","context_size"])r[d]!==s[d]&&(h[d]=r[d]);t({settings:{gen:h}},"Generation settings saved for this chat")},p=()=>{l({...s}),t({settings:{gen:{}}},"Using default settings")};return o`<div class="panel">
    <p class="muted small">Overrides for this chat only. Global defaults live in Settings → Generation.</p>
    <${le} label="Think before replying" hint="The model reasons privately first (slower, often smarter)." checked=${r.reasoning==="on"}
      onChange=${h=>u("reasoning")(h?"on":"off")} />
    <${G} label="Temperature" min=${0} max=${2} step=${.05} value=${r.temperature} onChange=${u("temperature")} hint="Higher is more creative, lower is more focused." />
    <${G} label="Min P" min=${0} max=${.5} step=${.01} value=${r.min_p} onChange=${u("min_p")} hint="Cuts unlikely words. 0.05 to 0.1 works well." />
    <${G} label="Top P" min=${.5} max=${1} step=${.01} value=${r.top_p} onChange=${u("top_p")} />
    <${G} label="Top K" min=${0} max=${200} step=${1} value=${r.top_k} onChange=${u("top_k")} format=${h=>h||"off"} />
    <${G} label="Repetition penalty" min=${1} max=${1.5} step=${.01} value=${r.repetition_penalty} onChange=${u("repetition_penalty")} />
    <${G} label="Max reply length (tokens)" min=${64} max=${2048} step=${16} value=${r.max_tokens} onChange=${u("max_tokens")} />
    <${G} label="Context size (tokens)" min=${2048} max=${Math.max(a.status.max_model_len||32768,2048)} step=${1024}
      value=${Math.min(r.context_size,a.status.max_model_len||r.context_size)} onChange=${u("context_size")}
      hint="How much of the conversation the model reads. Limited by the server." />
    <div class="row end gap">
      <button class="btn ghost small" onClick=${p}>Reset</button>
      <button class="btn primary small" onClick=${c}>Save</button>
    </div>
  </div>`}function bs({character:e,reload:t}){let a=O(),[n,i]=b(Te()),[s,r]=b({name:"",rate:1,pitch:1,...e.voice||{}});N(()=>{let p=setInterval(()=>{let h=Te();h.length!==n.length&&i(h)},500);return()=>clearInterval(p)},[n.length]);let l=async p=>{r(p);try{await w(`/api/characters/${e.id}`,{method:"PATCH",body:{voice:p}}),await oe(),t()}catch(h){S(h)}},u=e.greeting?Se(e.greeting.replace(/\*[^*]+\*/g,"")).slice(0,160):`Hello, I'm ${e.name}.`,c=[...n].sort((p,h)=>(p.lang||"").localeCompare(h.lang||"")||p.name.localeCompare(h.name));return o`<div class="panel">
    <p class="muted small">Voices come from your browser and device, so the list differs between devices.</p>
    <label class="field"><span class="field-label">Voice for ${e.name}</span>
      <select class="input" value=${s.name} onChange=${p=>l({...s,name:p.target.value})}>
        <option value="">Browser default</option>
        ${c.map(p=>o`<option value=${p.name}>${p.name} (${p.lang})</option>`)}
      </select>
    </label>
    <${G} label="Speed" min=${.5} max=${2} step=${.05} value=${s.rate} onChange=${p=>r({...s,rate:p})} />
    <${G} label="Pitch" min=${0} max=${2} step=${.05} value=${s.pitch} onChange=${p=>r({...s,pitch:p})} />
    <div class="row gap">
      <button class="btn ghost small" onClick=${()=>it(u,s)}><${f} name="play" size=${15} />Test</button>
      <button class="btn primary small" onClick=${()=>l(s)}>Save</button>
    </div>
    <div class="divider"></div>
    <${le} label="Read replies aloud automatically" checked=${!!a.prefs.autoplay_voice} onChange=${p=>de({autoplay_voice:p})} />
  </div>`}function _s({chat:e,characters:t,patchChat:a}){let n=O(),i=e.member_ids,s=n.characters.filter(r=>!i.includes(r.id));return o`<div class="panel">
    <div class="list">
      ${t.map(r=>o`<div class="list-row">
        <${H} src=${r.avatar} name=${r.name} size=${36} />
        <span class="list-main"><span class="list-title">${r.name}</span><span class="list-sub">${r.tagline}</span></span>
        <button class="icon-btn small" disabled=${i.length<=1} aria-label=${`Remove ${r.name}`} title="Remove from chat"
          onClick=${()=>a({member_ids:i.filter(l=>l!==r.id)},`${r.name} left the chat`)}><${f} name="x" size=${16} /></button>
      </div>`)}
    </div>
    <div class="divider"></div>
    <p class="muted small">Add characters</p>
    <div class="list">
      ${s.map(r=>o`<button class="list-row" onClick=${()=>a({member_ids:[...i,r.id]},`${r.name} joined the chat`)}>
        <${H} src=${r.avatar} name=${r.name} size=${36} />
        <span class="list-main"><span class="list-title">${r.name}</span><span class="list-sub">${r.tagline}</span></span>
        <${f} name="plus" size=${16} />
      </button>`)}
    </div>
  </div>`}function ys({character:e,onClose:t,send:a,busy:n,gen:i,stop:s}){let[r,l]=b("idle"),[u,c]=b(""),[p,h]=b(!1),[d,m]=b(""),g=j(!0),v=j(!1);v.current=p;let k=async()=>{for(;g.current;){if(v.current||!Tt){await new Promise(L=>setTimeout(L,300));continue}l("listening"),c("");let x="";try{x=await We({onInterim:c})}catch(L){m(L.message),h(!0);continue}if(!g.current)break;x&&(c(x),l("thinking"),await a(x),l("idle"))}};N(()=>(g.current=!0,Tt||m("Voice input is not supported in this browser (try Chrome, Edge or Safari). Type your messages; replies are read aloud."),k(),()=>{g.current=!1,ot(),rt()}),[]);let T=n?i&&i.content?"Speaking…":"Thinking…":r==="listening"?"Listening…":p?"Microphone off":"Connected";return o`<div class="call-overlay" role="dialog" aria-label=${`Call with ${e.name}`}>
    <div class="call-card">
      <div class=${C("call-avatar",(n||r==="listening")&&"pulse")}><${H} src=${e.avatar} name=${e.name} size=${132} /></div>
      <div class="call-name">${e.name}</div>
      <div class="call-state">${T}</div>
      ${u&&o`<div class="call-heard">“${u}”</div>`}
      ${d&&o`<div class="call-error">${d}</div>`}
      <div class="call-actions">
        <button class=${C("call-btn",p&&"off")} aria-label=${p?"Unmute":"Mute"} disabled=${!Tt}
          onClick=${()=>{h(!p),p||ot()}}><${f} name=${p?"mic-off":"mic"} size=${24} /></button>
        <button class="call-btn end" aria-label="End call" onClick=${()=>{g.current=!1,n&&s(),t()}}>
          <${f} name="phone-off" size=${24} /></button>
      </div>
    </div>
  </div>`}function me({c:e}){return o`<a href=${`/talk/${e.id}`} class="char-card" title=${e.name}
    onClick=${t=>{!A.embedded&&(t.metaKey||t.ctrlKey||t.shiftKey)||(t.preventDefault(),Oe(e.id))}}>
    <${H} src=${e.avatar} name=${e.name} size=${96} height=${128} round=${!1} class="char-card-img" />
    <div class="char-card-body">
      <div class="char-card-name">${e.name}</div>
      <div class="char-card-by">By @${e.creator||"you"}</div>
      <div class="char-card-desc">${e.tagline||e.description}</div>
      <div class="char-card-stats"><${f} name="message-circle" size=${13} /><span>${xe(e.interactions)}</span>
        ${e.liked&&o`<${f} name="heart" size=${13} fill="currentColor" class="liked" />`}</div>
    </div>
  </a>`}function ra({title:e,items:t,render:a,action:n}){let i=j(),s=r=>i.current&&i.current.scrollBy({left:r*i.current.clientWidth*.8,behavior:"smooth"});return t.length?o`<section class="section">
    <div class="section-head">
      <h2>${e}</h2>
      <div class="section-actions">${n}
        <button class="icon-btn small" aria-label="Scroll left" onClick=${()=>s(-1)}><${f} name="chevron-left" size=${18} /></button>
        <button class="icon-btn small" aria-label="Scroll right" onClick=${()=>s(1)}><${f} name="chevron-right" size=${18} /></button>
      </div>
    </div>
    <div class="carousel" ref=${i}>${t.map(a)}</div>
  </section>`:null}var ks=[{icon:"book-open",title:"Learn something new",sub:"Professor Ada Quill",id:"c_professor_quill"},{icon:"globe",title:"Practice a language",sub:"Nova",id:"c_nova_language"},{icon:"swords",title:"Start an adventure",sub:"The Dungeon Master",id:"c_dungeon_master"},{icon:"square-pen",title:"Write a story together",sub:"Sol",id:"c_sol_writer"},{icon:"users",title:"Practice an interview",sub:"Morgan Reyes",id:"c_interview_coach"}];function ws(e){let t=Math.floor(Date.now()/864e5);return[...e].map((a,n)=>[Math.sin(t*9301+n*49297)%1,a]).sort((a,n)=>a[0]-n[0]).map(a=>a[1])}function hn({initial:e="",autoFocus:t=!1,large:a=!1}){let[n,i]=b(e),s=j();return N(()=>{t&&s.current&&ge(s.current)},[]),o`<form class=${C("search-box",a&&"large")} role="search"
    onSubmit=${r=>{r.preventDefault(),E(`/search?q=${encodeURIComponent(n.trim())}`)}}>
    <${f} name="search" size=${18} />
    <input ref=${s} type="search" placeholder="Search" aria-label="Search characters" value=${n}
      onInput=${r=>{i(r.target.value),a&&E(`/search?q=${encodeURIComponent(r.target.value)}`,{replace:!0})}} />
  </form>`}function mn(){let e=O(),[t,a]=b("All"),n=e.characters.filter(m=>(m.visibility||"public")==="public"||!m.builtin),i=e.profile.display_name||e.profile.username,s=[];for(let m of e.chats)for(let g of m.member_ids||[])!s.includes(g)&&_e(g)&&s.push(g);let r=s.slice(0,4).map(_e),l=[...r,...ws(n.filter(m=>!r.includes(m)))].slice(0,14),u=[...n].filter(m=>m.builtin).sort((m,g)=>(g.likes||0)-(m.likes||0)||g.interactions-m.interactions).slice(0,12),c=e.characters.filter(m=>!m.builtin),p=["All",...Array.from(new Set(n.flatMap(m=>m.tags||[]))).sort()],h=t==="All"?n:n.filter(m=>(m.tags||[]).includes(t)),d=ks.filter(m=>_e(m.id));return o`<div class="page home">
    <header class="home-head">
      <div class="welcome">
        <div class="welcome-sub">Welcome back,</div>
        <div class="welcome-name"><${H} src=${e.profile.avatar} name=${i} size=${30} /><span>${i}</span></div>
      </div>
      <${hn} />
    </header>

    <${ra} title="For you" items=${l} render=${m=>o`<${me} key=${m.id} c=${m} />`} />

    ${d.length>0&&o`<section class="section">
      <div class="section-head"><h2>Try these</h2></div>
      <div class="suggestions">
        ${d.map(m=>{let g=_e(m.id);return o`<button class="suggestion" key=${m.id} onClick=${()=>Oe(m.id)}>
            <${H} src=${g.avatar} name=${g.name} size=${44} round=${!1} />
            <span class="suggestion-text"><span class="suggestion-title">${m.title}</span><span class="suggestion-sub">${m.sub}</span></span>
            <${f} name="chevron-right" size=${18} class="suggestion-arrow" />
          </button>`})}
      </div>
    </section>`}

    <${ra} title="Featured" items=${u} render=${m=>o`<${me} key=${m.id} c=${m} />`} />

    ${c.length>0&&o`<${ra} title="Your characters" items=${c}
      action=${o`<a class="link-btn" href="/profile" onClick=${m=>ae(m,"/profile")}>See all</a>`}
      render=${m=>o`<${me} key=${m.id} c=${m} />`} />`}

    <section class="section">
      <div class="section-head"><h2>Explore by category</h2></div>
      <div class="chips" role="tablist" aria-label="Categories">
        ${p.map(m=>o`<button role="tab" key=${m} aria-selected=${m===t?"true":"false"} class=${C("chip",m===t&&"active")}
          onClick=${()=>a(m)}>${m}</button>`)}
      </div>
      <div class="card-grid">
        ${h.map(m=>o`<${me} key=${m.id} c=${m} />`)}
        <a class="char-card create-card" href="/create" onClick=${m=>ae(m,"/create")}>
          <div class="create-card-icon"><${f} name="plus" size=${28} /></div>
          <div class="char-card-body"><div class="char-card-name">Create a character</div>
            <div class="char-card-desc">Design a personality, a greeting and a story, then start chatting.</div></div>
        </a>
      </div>
    </section>
  </div>`}function $n({q:e}){let t=O(),a=e.toLowerCase().split(/\s+/).filter(Boolean),n=r=>a.every(l=>r.toLowerCase().includes(l)),i=a.length?t.characters.filter(r=>n([r.name,r.tagline,r.description,r.tags.join(" "),r.creator].join(" "))).sort((r,l)=>l.name.toLowerCase().includes(a[0])-r.name.toLowerCase().includes(a[0])||l.interactions-r.interactions):[],s=a.length?t.chats.filter(r=>r.turn_count&&n([r.title||"",(r.member_ids||[]).map(l=>(_e(l)||{}).name||"").join(" "),r.last_message||""].join(" "))):[];return o`<div class="page search-page">
    <header class="search-head"><${hn} initial=${e} autoFocus=${!0} large=${!0} /></header>
    ${!a.length&&o`<section class="section"><div class="section-head"><h2>All characters</h2></div>
      <div class="card-grid">${t.characters.map(r=>o`<${me} key=${r.id} c=${r} />`)}</div></section>`}
    ${a.length>0&&o`<section class="section">
      <div class="section-head"><h2>Characters</h2><span class="muted">${i.length}</span></div>
      ${i.length?o`<div class="card-grid">${i.map(r=>o`<${me} key=${r.id} c=${r} />`)}</div>`:o`<${ke} icon="search" title="No characters found" body="Try another name or tag, or create this character yourself."
            action=${o`<button class="btn primary" onClick=${()=>E("/create")}>Create a character</button>`} />`}
    </section>`}
    ${s.length>0&&o`<section class="section">
      <div class="section-head"><h2>Chats</h2><span class="muted">${s.length}</span></div>
      <div class="list">
        ${s.map(r=>{let l=_e((r.member_ids||[])[0])||{};return o`<a class="list-row" href=${`/chat/${r.id}`} onClick=${u=>ae(u,`/chat/${r.id}`)}>
            <${H} src=${l.avatar} name=${l.name||"?"} size=${40} />
            <span class="list-main"><span class="list-title">${r.title||(r.member_ids||[]).map(u=>(_e(u)||{}).name).join(", ")}</span>
              <span class="list-sub">${Se(r.last_message).slice(0,140)}</span></span>
            <span class="list-meta">${je(r.updated_at)}</span>
          </a>`})}
      </div>
    </section>`}
  </div>`}var Cs=["Anime","Fantasy","Sci-Fi","Adventure","Romance","Mystery","Horror","Comedy","Slice of Life","Games","Helpers","Learning","Language Learning","Creativity & Writing","History","Movies & TV","Books","Discussion"];async function zt(){let e=await Fe(".json,.png,application/json,image/png");if(e)try{let t=await w("/api/characters/import",{method:"POST",raw:e,headers:{"Content-Type":"application/octet-stream"}});await oe(),B(`Imported ${t.name}`,"success"),E(`/character/${t.id}`)}catch(t){S(t)}}var fn={name:"",tagline:"",description:"",greeting:"",alt_greetings:[],definition:"",system_prompt:"",avatar:"",tags:[],visibility:"public",dynamic_greeting:!1,definition_private:!1,voice:{}};function Ms(e){return Math.ceil((e||"").length/3.6)}function xs(e,t,a){if(!e)return t+a;let n=e.selectionStart??t.length,i=e.selectionEnd??t.length,s=t.slice(0,n)+a+t.slice(i);return requestAnimationFrame(()=>{ge(e),e.selectionStart=e.selectionEnd=n+a.length}),s}var Et=3;function oa({id:e}){let a=O().limits,[n,i]=b(e?null:{...fn}),[s,r]=b(!!e),[l,u]=b(!1),[c,p]=b(""),h=j(null);if(N(()=>{e&&w(`/api/characters/${e}`).then(_=>i({...fn,..._})).catch(_=>{S(_),E("/")})},[e]),!n)return o`<div class="page-center"><${ee} size=${28} /></div>`;let d=_=>I=>i(z=>({...z,[_]:I})),m=n.name.trim().length>=Et,g=_=>d("tags")(n.tags.includes(_)?n.tags.filter(I=>I!==_):[...n.tags,_].slice(0,12)),v=()=>{let _=c.trim().slice(0,30);_&&!n.tags.includes(_)&&d("tags")([...n.tags,_].slice(0,12)),p("")},k=async _=>{if(!m)return B(`The name needs at least ${Et} characters`,"error");u(!0);try{let I={...n,alt_greetings:(n.alt_greetings||[]).filter(M=>M.trim())},z=e?await w(`/api/characters/${e}`,{method:"PATCH",body:I}):await w("/api/characters",{method:"POST",body:I});await oe(),B(e?"Character saved":`${z.name} was created`,"success"),_?await Ee(z.id):E(`/character/${z.id}`)}catch(I){S(I)}finally{u(!1)}},T=async()=>{if(await re({title:`Delete ${n.name}?`,body:"The character and all chats with it will be permanently deleted.",confirm:"Delete",danger:!0}))try{await w(`/api/characters/${e}`,{method:"DELETE"}),await Promise.all([oe(),Z()]),B("Character deleted"),E("/")}catch(_){S(_)}},x=async()=>{try{let _=await w(`/api/characters/${e}/duplicate`,{method:"POST"});await oe(),E(`/edit/${_.id}`),B("Copy created. You are now editing the copy.")}catch(_){S(_)}},L=Te();return o`<div class="page form-page">
    <header class="form-head">
      <button class="icon-btn" aria-label="Back" onClick=${()=>wt("/")}><${f} name="arrow-left" /></button>
      <h1>${e?`Edit ${n.name||"character"}`:"Create a Character"}</h1>
      ${e&&o`<div class="form-head-actions">
        <button class="btn ghost small" onClick=${()=>ce(`/api/characters/${e}/export?format=json`)}><${f} name="download" size=${15} />Export</button>
        <button class="btn ghost small" onClick=${x}><${f} name="copy" size=${15} />Duplicate</button>
      </div>`}
    </header>

    <div class="form-card">
      <div class="avatar-field">
        <${He} value=${n.avatar} onChange=${d("avatar")} name=${n.name||"?"} size=${112} label="Character image" />
        <span class="hint">Square images work best (PNG, JPEG, WebP, GIF up to 12 MB).</span>
      </div>

      <${Q} label="Character name" required value=${n.name} onInput=${d("name")} max=${a.name} placeholder="e.g. Albert Einstein"
        hint=${n.name&&n.name.trim().length<Et?`At least ${Et} characters.`:""} />
      <${Q} label="Tagline" value=${n.tagline} onInput=${d("tagline")} max=${a.tagline} placeholder="Add a short tagline of your Character" />
      <${Q} label="Description" multiline rows=${3} value=${n.description} onInput=${d("description")} max=${a.description}
        placeholder="How would your Character describe themselves?" />
      <${Q} label="Greeting" multiline rows=${4} value=${n.greeting} onInput=${d("greeting")} max=${a.greeting}
        placeholder="e.g. Hello, I am Albert. Ask me anything about my scientific contributions."
        hint="The first message your character sends. Use *asterisks* for actions. {{user}} becomes the user's name." />

      ${pe&&o`<label class="field"><span class="field-label">Voice</span>
        <div class="row gap">
          <select class="input" value=${(n.voice||{}).name||""} onChange=${_=>d("voice")({...n.voice||{},name:_.target.value})}>
            <option value="">Browser default</option>
            ${L.map(_=>o`<option value=${_.name}>${_.name} (${_.lang})</option>`)}
          </select>
          <button type="button" class="btn ghost small" onClick=${()=>it(n.greeting||`Hello, I'm ${n.name||"your character"}.`,n.voice||{})}>
            <${f} name="play" size=${15} />Test</button>
        </div>
        <span class="hint">Voices are provided by the browser and may differ on other devices.</span></label>`}

      <div class="field">
        <span class="field-label">Tags</span>
        <div class="chips wrap">
          ${[...new Set([...Cs,...n.tags])].map(_=>o`<button type="button" class=${C("chip small",n.tags.includes(_)&&"active")}
            aria-pressed=${n.tags.includes(_)?"true":"false"} onClick=${()=>g(_)}>${_}</button>`)}
        </div>
        <div class="row gap">
          <input class="input" placeholder="Add a custom tag" value=${c} maxLength=${30} onInput=${_=>p(_.target.value)}
            onKeyDown=${_=>{_.key==="Enter"&&(_.preventDefault(),v())}} />
          <button type="button" class="btn ghost small" disabled=${!c.trim()} onClick=${v}>Add</button>
        </div>
      </div>

      <div class="field">
        <span class="field-label">Visibility</span>
        <${Ie} value=${n.visibility} onChange=${d("visibility")} options=${[{value:"public",label:"Public",icon:"globe"},{value:"unlisted",label:"Unlisted",icon:"link"},{value:"private",label:"Private",icon:"lock"}]} />
        <span class="hint">${{public:"Shown on Discover and in search.",unlisted:"Hidden from Discover; still in search and your profile.",private:"Only on your profile."}[n.visibility]}</span>
      </div>

      <button type="button" class="disclosure" aria-expanded=${s?"true":"false"} onClick=${()=>r(!s)}>
        <${f} name=${s?"chevron-up":"chevron-down"} size=${18} />More options
      </button>
      ${s&&o`<div class="advanced">
        <${Q} label="Definition" multiline rows=${12} mono value=${n.definition} onInput=${d("definition")} max=${a.definition}
          inputRef=${h}
          toolbar=${o`<div class="field-toolbar" role="toolbar" aria-label="Insert into definition">
            ${[["{{char}}","Insert {{char}}"],["{{user}}","Insert {{user}}"],[`
END_OF_DIALOG
`,"Insert end of dialog"]].map(([_,I])=>o`
              <button type="button" class="chip small" key=${I}
                onClick=${z=>{z.preventDefault(),d("definition")(xs(h.current,n.definition||"",_))}}>${I}</button>`)}
          </div>`}
          placeholder=${`Describe personality, background, appearance, how they talk, and add example conversations, e.g.

{{char}}: *adjusts glasses* Ah, a fellow curious mind!
{{user}}: What are you working on?
{{char}}: Relativity, of course. Light is the key.`}
          hint=${`Everything the character should know. Example dialogue lines with {{char}}: and {{user}}: teach their voice. About ${Ms(n.definition)} tokens.`} />
        <${le} label="AI-generated greeting for new chats" hint="Write a fresh opening message for each new chat instead of always using the greeting."
          checked=${n.dynamic_greeting} onChange=${d("dynamic_greeting")} />
        <${le} label="Keep definition private when sharing" hint="Exported cards will not include the definition."
          checked=${n.definition_private} onChange=${d("definition_private")} />
        <div class="field">
          <span class="field-head"><span class="field-label">Alternate greetings</span><span class="counter">${(n.alt_greetings||[]).length}</span></span>
          <span class="hint">Extra openings you can swipe between at the start of a chat.</span>
          ${(n.alt_greetings||[]).map((_,I)=>o`<div class="alt-greeting">
            <textarea class="input" rows="3" value=${_} maxLength=${a.greeting}
              onInput=${z=>d("alt_greetings")(n.alt_greetings.map((M,V)=>V===I?z.target.value:M))}></textarea>
            <button type="button" class="icon-btn small" aria-label="Remove greeting" onClick=${()=>d("alt_greetings")(n.alt_greetings.filter((z,M)=>M!==I))}>
              <${f} name="trash-2" size=${16} /></button>
          </div>`)}
          <button type="button" class="btn ghost small" onClick=${()=>d("alt_greetings")([...n.alt_greetings||[],""])}>
            <${f} name="plus" size=${15} />Add greeting</button>
        </div>
        <${Q} label="Custom instructions" multiline rows=${4} mono value=${n.system_prompt} onInput=${d("system_prompt")} max=${a.system_prompt}
          placeholder="Optional rules for the model, e.g. Always answer in Spanish. Never break character."
          hint="Added to the system prompt for this character only." />
      </div>`}

      <div class="form-actions">
        ${e&&o`<button class="btn danger-ghost" onClick=${T}><${f} name="trash-2" size=${16} />Delete</button>`}
        <span class="spacer"></span>
        <button class="btn ghost" disabled=${l||!m} onClick=${()=>k(!0)}>${e?"Save & chat":"Create & chat"}</button>
        <button class="btn primary" disabled=${l||!m} onClick=${()=>k(!1)}>${l?o`<${ee} size=${16} />`:e?"Save":"Create Character"}</button>
      </div>
    </div>
  </div>`}var vn=[["account","Account","user"],["preferences","Preferences","palette"],["generation","Generation","sliders-horizontal"],["muted","Muted words","volume-x"],["data","Data","archive"],["model","Model","cpu"]];function gn(){let{hash:e}=nt(),t=vn.some(n=>n[0]===e)?e:"account",a=n=>E(`/settings#${n}`,{replace:!0});return o`<div class="page settings-page">
    <header class="form-head"><h1>Settings</h1></header>
    <div class="settings-layout">
      <nav class="settings-nav" role="tablist">
        ${vn.map(([n,i,s])=>o`<button role="tab" aria-selected=${t===n?"true":"false"} class=${C("settings-tab",t===n&&"active")}
          onClick=${()=>a(n)}><${f} name=${s} size=${18} />${i}</button>`)}
      </nav>
      <div class="settings-body">
        ${t==="account"&&o`<${Ss} />`}
        ${t==="preferences"&&o`<${Ts} />`}
        ${t==="generation"&&o`<${Es} />`}
        ${t==="muted"&&o`<${zs} />`}
        ${t==="data"&&o`<${Ps} />`}
        ${t==="model"&&o`<${As} />`}
      </div>
    </div>
  </div>`}function Ss(){let e=O();return o`<section class="settings-card">
    <h2>Account</h2>
    <div class="kv"><span>Display name</span><b>${e.profile.display_name||"—"}</b></div>
    <div class="kv"><span>Username</span><b>@${e.profile.username}</b></div>
    <div class="kv"><span>Personas</span><b>${e.personas.length}</b></div>
    <div class="row gap">
      <button class="btn primary small" onClick=${sa}>Edit profile</button>
      <button class="btn ghost small" onClick=${()=>E("/profile?tab=personas")}>Manage personas</button>
    </div>
  </section>`}function Ts(){let t=O().prefs;return o`<section class="settings-card">
    <h2>Preferences</h2>
    <div class="field"><span class="field-label">Theme</span>
      <${Ie} value=${t.theme} onChange=${a=>de({theme:a})} options=${[{value:"dark",label:"Dark",icon:"moon"},{value:"light",label:"Light",icon:"sun"},{value:"system",label:"System",icon:"cpu"}]} /></div>
    <div class="field"><span class="field-label">Text size</span>
      <${Ie} value=${t.font_size} onChange=${a=>de({font_size:a})} options=${[{value:"sm",label:"Small"},{value:"md",label:"Medium"},{value:"lg",label:"Large"}]} /></div>
    <div class="field"><span class="field-label">Message layout</span>
      <${Ie} value=${t.chat_layout} onChange=${a=>de({chat_layout:a})} options=${[{value:"classic",label:"Classic"},{value:"stacked",label:"Stacked"}]} /></div>
    <${le} label="Press Enter to send" hint="Shift+Enter adds a new line. On phones Enter always adds a new line." checked=${t.enter_to_send}
      onChange=${a=>de({enter_to_send:a})} />
    <${le} label="Show the model's thinking" hint="When thinking is on, show the reasoning above replies (collapsed)." checked=${t.show_reasoning}
      onChange=${a=>de({show_reasoning:a})} />
    <${le} label="Read replies aloud automatically" checked=${t.autoplay_voice} onChange=${a=>de({autoplay_voice:a})} />
  </section>`}function Es(){let e=O(),[t,a]=b({...e.gen}),[n,i]=b(!1),s=c=>p=>a(h=>({...h,[c]:p})),r=async()=>{i(!0);try{let c=await w("/api/settings",{method:"PATCH",body:{gen:t}});R({gen:c.gen}),B("Generation defaults saved","success")}catch(c){S(c)}finally{i(!1)}},l=async()=>{if(!await re({title:"Reset generation settings?",body:"All generation defaults go back to the recommended values.",confirm:"Reset"}))return;let c=await w("/api/settings",{method:"PATCH",body:{reset_gen:!0}});R({gen:c.gen}),a({...c.gen})},u=e.status.max_model_len||131072;return o`<section class="settings-card">
    <h2>Generation defaults</h2>
    <p class="muted small">Used by every chat unless a chat's Style or its own generation settings override them.</p>
    <${le} label="Think before replying" hint="Prefills a <think> block so the model plans its reply first. Slower, often more coherent."
      checked=${t.reasoning==="on"} onChange=${c=>s("reasoning")(c?"on":"off")} />
    ${t.reasoning==="on"&&o`<${G} label="Thinking budget (extra tokens)" min=${256} max=${4096} step=${64} value=${t.reasoning_budget} onChange=${s("reasoning_budget")} />`}
    <${G} label="Temperature" min=${0} max=${2} step=${.05} value=${t.temperature} onChange=${s("temperature")} />
    <${G} label="Min P" min=${0} max=${.5} step=${.01} value=${t.min_p} onChange=${s("min_p")} />
    <${G} label="Top P" min=${.5} max=${1} step=${.01} value=${t.top_p} onChange=${s("top_p")} />
    <${G} label="Top K" min=${0} max=${200} step=${1} value=${t.top_k} onChange=${s("top_k")} format=${c=>c||"off"} />
    <${G} label="Repetition penalty" min=${1} max=${1.5} step=${.01} value=${t.repetition_penalty} onChange=${s("repetition_penalty")} />
    <${G} label="Frequency penalty" min=${0} max=${1} step=${.01} value=${t.frequency_penalty} onChange=${s("frequency_penalty")} />
    <${G} label="Presence penalty" min=${0} max=${1} step=${.01} value=${t.presence_penalty} onChange=${s("presence_penalty")} />
    <${G} label="Max reply length (tokens)" min=${64} max=${2048} step=${16} value=${t.max_tokens} onChange=${s("max_tokens")} />
    <${G} label="Context size (tokens)" min=${2048} max=${u} step=${1024} value=${Math.min(t.context_size,u)}
      onChange=${s("context_size")} hint=${`The server allows up to ${u.toLocaleString()} tokens.`} />
    <div class="field"><span class="field-label">Prompt format</span>
      <${Ie} value=${t.template} onChange=${s("template")} options=${[{value:"llama3",label:"Llama 3"},{value:"chatml",label:"ChatML"},{value:"server",label:"Server template"}]} />
      <span class="hint">Llama 3 is right for Vulpecula. "Server template" lets the model server format messages (any model).</span></div>
    <${Q} label="System prompt" multiline rows=${5} mono value=${t.system_prompt} onInput=${s("system_prompt")} max=${4e3}
      placeholder="Leave empty for the built-in roleplay prompt. Use {{char}} and {{user}}."
      hint="The opening instruction. Character details, persona, memories and guidelines are added after it automatically." />
    <div class="row end gap">
      <button class="btn ghost small" onClick=${l}>Reset to recommended</button>
      <button class="btn primary small" disabled=${n} onClick=${r}>Save</button>
    </div>
  </section>`}function zs(){let e=O(),[t,a]=b([...e.mutedWords]),[n,i]=b(""),s=async l=>{a(l);try{let u=await w("/api/settings",{method:"PATCH",body:{muted_words:l}});R({mutedWords:u.muted_words})}catch(u){S(u)}},r=()=>{let l=n.trim();l&&!t.includes(l)&&s([...t,l]),i("")};return o`<section class="settings-card">
    <h2>Muted words</h2>
    <p class="muted small">Characters will avoid these words in every chat (the model is prevented from generating them). Up to 100 words.</p>
    <div class="row gap">
      <input class="input" placeholder="Add a word or phrase" value=${n} maxLength=${40} onInput=${l=>i(l.target.value)}
        onKeyDown=${l=>{l.key==="Enter"&&(l.preventDefault(),r())}} />
      <button class="btn primary small" disabled=${!n.trim()||t.length>=100} onClick=${r}>Add</button>
    </div>
    <div class="chips wrap">
      ${t.map(l=>o`<span class="chip static">${l}<button class="chip-x" aria-label=${`Unmute ${l}`} onClick=${()=>s(t.filter(u=>u!==l))}>
        <${f} name="x" size=${13} /></button></span>`)}
      ${!t.length&&o`<span class="muted small">No muted words.</span>`}
    </div>
  </section>`}function Ps(){let[e,t]=b(!1),a=async n=>{let i=await Fe(".json,application/json");if(i&&!(n&&!await re({title:"Replace everything?",body:"All current characters, chats and settings will be replaced by the backup.",confirm:"Replace",danger:!0}))){t(!0);try{let s=await w(`/api/restore?replace=${n?1:0}`,{method:"POST",raw:i,headers:{"Content-Type":"application/json"}});await Promise.all([oe(),Z(),Re()]),B(`Restored ${s.restored.characters||0} characters and ${s.restored.chats||0} chats`,"success")}catch(s){S(s)}finally{t(!1)}}};return o`<section class="settings-card">
    <h2>Your data</h2>
    <p class="muted small">Everything is stored on the machine running the notebook. Cloud notebook sessions can be reset, so download a backup now and then.</p>
    <div class="stack">
      <button class="btn primary" onClick=${()=>ce("/api/backup")}><${f} name="download" size=${16} />Download backup</button>
      <button class="btn ghost" disabled=${e} onClick=${()=>a(!1)}><${f} name="upload" size=${16} />Restore backup (merge)</button>
      <button class="btn ghost" disabled=${e} onClick=${()=>a(!0)}><${f} name="rotate-ccw" size=${16} />Restore backup (replace all)</button>
      <button class="btn ghost" onClick=${zt}><${f} name="file-json" size=${16} />Import character card (.json / .png)</button>
    </div>
  </section>`}function As(){let e=O(),[t,a]=b(e.status),[n,i]=b(!1),s=async()=>{i(!0);try{let r=await w("/api/status");a(r),R({status:r})}catch(r){S(r)}finally{i(!1)}};return N(()=>{s()},[]),o`<section class="settings-card">
    <h2>Model</h2>
    <div class="kv"><span>Status</span><b class=${t.ready?"ok":"warn"}>${t.ready?"Ready":"Not ready"}</b></div>
    <div class="kv"><span>Model</span><b>${t.label||t.model||"—"}</b></div>
    <div class="kv"><span>Server model id</span><b class="mono">${t.model||"—"}</b></div>
    <div class="kv"><span>Backend</span><b>${t.backend}</b></div>
    <div class="kv"><span>Max context</span><b>${t.max_model_len?t.max_model_len.toLocaleString()+" tokens":"—"}</b></div>
    <div class="kv"><span>Token counting</span><b>${t.exact_tokens?"Exact (model tokenizer)":"Estimated"}</b></div>
    <div class="kv"><span>Replies in progress</span><b>${t.generating||0}</b></div>
    ${!t.ready&&t.error&&o`<p class="form-error small">${t.error}</p>`}
    <p class="muted small">The model is started by the notebook. While it loads, the rest of the app already works.</p>
    <button class="btn ghost small" disabled=${n} onClick=${s}>${n?o`<${ee} size=${14} />`:o`<${f} name="refresh-cw" size=${15} />`}Refresh</button>
  </section>`}function bn(e,t){let a=new Set(e.tags||[]);return t.filter(n=>n.id!==e.id&&(n.visibility||"public")!=="private").map(n=>[n,(n.tags||[]).filter(i=>a.has(i)).length]).filter(([,n])=>n>0).sort((n,i)=>i[1]-n[1]||(i[0].interactions||0)-(n[0].interactions||0)).slice(0,6).map(([n])=>n)}function _n({id:e}){let t=O(),[a,n]=b(null),[i,s]=b([]),[r,l]=b(""),u=()=>Promise.all([w(`/api/characters/${e}`),w(`/api/chats?character_id=${encodeURIComponent(e)}`)]).then(([p,h])=>{n(p),s(h.filter(d=>d.member_ids.length===1))}).catch(p=>l(p.message));if(N(()=>{u()},[e]),r)return o`<div class="page-center"><${ke} icon="triangle-alert" title="Character not found" body=${r} /></div>`;if(!a)return o`<div class="page-center"><${ee} size=${28} /></div>`;let c=async()=>{try{await w(`/api/characters/${e}/like`,{method:"POST",body:{liked:!a.liked}}),await oe(),u()}catch(p){S(p)}};return o`<div class="page character-page">
    <header class="char-hero">
      <${H} src=${a.avatar} name=${a.name} size=${120} />
      <h1 class="char-hero-name">${a.name}</h1>
      ${a.tagline&&o`<div class="char-hero-tagline">${a.tagline}</div>`}
      <div class="muted small">By @${a.creator||"you"} · <${f} name="message-circle" size=${13} /> ${xe(a.interactions)}
        · ${a.visibility==="public"?"Public":a.visibility==="unlisted"?"Unlisted":"Private"}</div>
      <div class="char-hero-actions">
        <button class="btn primary" onClick=${()=>Oe(e)}><${f} name="message-circle" size=${17} />Chat</button>
        <button class="btn ghost" onClick=${()=>Ee(e)}><${f} name="message-square-plus" size=${17} />New chat</button>
        <button class=${C("btn",a.liked?"primary-soft":"ghost")} onClick=${c}><${f} name="heart" size=${17} fill=${a.liked?"currentColor":"none"} />${a.liked?"Liked":"Like"}</button>
        <button class="btn ghost" onClick=${()=>E(`/group/new?with=${e}`)}><${f} name="users" size=${17} />Group chat</button>
        <button class="btn ghost" onClick=${()=>E(`/edit/${e}`)}><${f} name="pencil" size=${17} />Edit</button>
        <button class="btn ghost" onClick=${()=>ce(`/api/characters/${e}/export?format=json`)}><${f} name="share-2" size=${17} />Export</button>
      </div>
      ${a.tags.length>0&&o`<div class="chips center">${a.tags.map(p=>o`<span class="chip small static">${p}</span>`)}</div>`}
    </header>
    ${a.description&&o`<section class="section"><div class="section-head"><h2>About</h2></div><p class="char-about">${a.description}</p></section>`}
    ${a.greeting&&o`<section class="section"><div class="section-head"><h2>Greeting</h2></div>
      <div class="greeting-preview md" dangerouslySetInnerHTML=${{__html:St(a.greeting)}}></div></section>`}
    <section class="section">
      <div class="section-head"><h2>Your chats</h2><span class="muted">${i.length}</span></div>
      ${i.length?o`<div class="list">${i.map(p=>o`<a class="list-row" href=${`/chat/${p.id}`} onClick=${h=>ae(h,`/chat/${p.id}`)}>
          <span class="list-main"><span class="list-title">${p.title||je(p.updated_at)}</span>
            <span class="list-sub">${Se(p.last_message||"").slice(0,140)}</span></span>
          <span class="list-meta">${Ve(p.turn_count,"message")}</span></a>`)}</div>`:o`<p class="muted">No chats yet.</p>`}
    </section>
    ${bn(a,t.characters).length>0&&o`<section class="section">
      <div class="section-head"><h2>Similar characters</h2></div>
      <div class="card-grid">${bn(a,t.characters).map(p=>o`<${me} key=${p.id} c=${p} />`)}</div>
    </section>`}
  </div>`}function yn({preselect:e}){let t=O(),[a,n]=b(e?[e]:[]),[i,s]=b(""),[r,l]=b(""),[u,c]=b(""),[p,h]=b(!1),d=v=>n(k=>k.includes(v)?k.filter(T=>T!==v):k.length>=8?k:[...k,v]),m=t.characters.filter(v=>!u||`${v.name} ${v.tagline} ${v.tags.join(" ")}`.toLowerCase().includes(u.toLowerCase())),g=async()=>{h(!0);try{let v=await w("/api/chats",{method:"POST",body:{character_ids:a,title:i,scenario:r}});await Z(),E(`/chat/${v.chat.id}`)}catch(v){S(v)}finally{h(!1)}};return o`<div class="page form-page">
    <header class="form-head">
      <button class="icon-btn" aria-label="Back" onClick=${()=>wt("/")}><${f} name="arrow-left" /></button>
      <h1>New group chat</h1>
    </header>
    <div class="form-card">
      <p class="muted">Pick two or more characters. They take turns replying, answer when you mention them by name, and can keep talking to each other with Auto.</p>
      <div class="selected-row">
        ${a.map(v=>{let k=t.characters.find(T=>T.id===v);return k&&o`<button class="chip" onClick=${()=>d(v)}>
          <${H} src=${k.avatar} name=${k.name} size=${20} />${k.name}<${f} name="x" size=${14} /></button>`})}
        ${!a.length&&o`<span class="muted small">No characters selected</span>`}
      </div>
      <input class="input" type="search" placeholder="Search characters" value=${u} onInput=${v=>c(v.target.value)} />
      <div class="pick-grid">
        ${m.map(v=>o`<button type="button" class=${C("pick",a.includes(v.id)&&"active")} aria-pressed=${a.includes(v.id)?"true":"false"}
          onClick=${()=>d(v.id)}>
          <${H} src=${v.avatar} name=${v.name} size=${44} />
          <span class="pick-text"><span class="pick-name">${v.name}</span><span class="pick-sub">${v.tagline}</span></span>
          <span class="pick-check">${a.includes(v.id)&&o`<${f} name="check" size=${16} />`}</span>
        </button>`)}
      </div>
      <${Q} label="Chat name (optional)" value=${i} onInput=${s} max=${80} placeholder="e.g. The Midnight Tavern" />
      <${Q} label="Scenario (optional)" multiline rows=${3} value=${r} onInput=${l} max=${t.limits.scenario||4e3}
        placeholder="Where are you and what is happening? e.g. Everyone is stuck in an elevator between floors." />
      <div class="form-actions"><span class="spacer"></span>
        <button class="btn primary" disabled=${p||a.length<2} onClick=${g}><${f} name="users" size=${16} />Start group chat</button>
      </div>
    </div>
  </div>`}var la=0;async function At(){clearTimeout(la);try{let e=await w("/api/auth");if(Jt({streamTransport:e.stream==="ws"?"ws":"sse"}),R({appName:e.app_name||D.appName}),e.required&&!e.ok){R({authRequired:!0,ready:!0});return}let t=await w("/api/bootstrap");R({ready:!0,authRequired:!1,bootError:null,appName:t.app_name,profile:t.profile,prefs:t.prefs,gen:t.gen,defaults:t.defaults,styles:t.styles,limits:t.limits,characters:t.characters,personas:t.personas,chats:t.chats,mutedWords:t.muted_words,status:t.status}),A.embedded||(document.title=t.app_name),Mt();let a=!1;try{a=!!localStorage.getItem("cc-onboarded")}catch{}!t.profile.display_name&&!a&&setTimeout(Ls,400)}catch(e){e.status===401?R({authRequired:!0,ready:!0}):(R({ready:!0,bootError:e.message||"The server did not answer."}),la=setTimeout(()=>{D.bootError&&At()},3e3))}}var Pt=0;async function wn(){if(!D.authRequired&&D.ready)try{let e=await w("/api/status"),t=D.status&&D.status.ready;R({status:e}),!t&&e.ready&&B(`Model ready: ${e.label||e.model}`,"success")}catch{}Pt=setTimeout(wn,D.status&&D.status.ready?15e3:4e3)}function kn(){try{localStorage.setItem("cc-onboarded","1")}catch{}}function Ls(){function e(){let[t,a]=b(""),n=async()=>{if(kn(),t.trim())try{let i=await w("/api/profile",{method:"PATCH",body:{display_name:t.trim()}});R({profile:i})}catch(i){S(i)}se()};return o`<form class="dialog-content" onSubmit=${i=>{i.preventDefault(),n()}}>
      <p class="muted">Characters will call you by this name. You can change it any time in Settings, or create personas for different roles.</p>
      <${Q} label="Your name" value=${t} onInput=${a} max=${40} placeholder="e.g. Alex" autoFocus />
      <div class="dialog-actions">
        <button type="button" class="btn ghost" onClick=${()=>{kn(),se()}}>Skip</button>
        <button type="submit" class="btn primary">Continue</button>
      </div>
    </form>`}be({title:`Welcome to ${D.appName}`,render:e,size:"small"})}function Rs(){let[e,t]=b(""),[a,n]=b(!1),[i,s]=b("");return o`<div class="auth-screen">
    <form class="auth-card" onSubmit=${async l=>{l.preventDefault(),n(!0),s("");try{await w("/api/auth",{method:"POST",body:{key:e.trim()}}),R({authRequired:!1,ready:!1}),await At()}catch(u){s(u.message)}finally{n(!1)}}}>
      <div class="brand big">${D.appName}</div>
      <p class="muted">This chat is private. Enter the access key printed in your notebook, or open the full link that includes <code>?key=</code>.</p>
      <input class="input" type="password" autocomplete="current-password" placeholder="Access key" value=${e} aria-label="Access key"
        onInput=${l=>t(l.target.value)} autoFocus />
      ${i&&o`<div class="form-error">${i}</div>`}
      <button class="btn primary wide" disabled=${a||!e.trim()}>${a?o`<${ee} />`:"Enter"}</button>
    </form>
  </div>`}function Is(e,t){let a=[],n=new Set;for(let i of e){if(!i.turn_count&&i.id!==t)continue;let s=(i.member_ids||[]).map(_e).filter(Boolean);s.length&&(s.length>1?a.push({key:i.id,chat:i,members:s,group:!0}):n.has(s[0].id)||(n.add(s[0].id),a.push({key:s[0].id,chat:i,members:s,group:!1})))}return a}function Ds({row:e,active:t}){let{chat:a,members:n,group:i}=e,s=n[0],r=i?a.title||n.map(c=>c.name).join(", "):s.name,l=i?n.map(c=>c.name.split(" ")[0]).join(", "):s.tagline||"",u=async()=>{if(await re({title:"Delete this chat?",body:"The conversation will be permanently deleted.",confirm:"Delete",danger:!0}))try{await w(`/api/chats/${a.id}`,{method:"DELETE"}),await Z(),t&&E("/")}catch(c){S(c)}};return o`<div class=${C("sb-chat",t&&"active")}>
    <a href=${`/chat/${a.id}`} onClick=${c=>ae(c,`/chat/${a.id}`)} class="sb-chat-link" title=${r}>
      ${i?o`<span class="avatar-stack sb-stack">${n.slice(0,2).map(c=>o`<${H} src=${c.avatar} name=${c.name} size=${26} />`)}</span>`:o`<${H} src=${s.avatar} name=${s.name} size=${36} />`}
      <span class="sb-chat-text">
        <span class="sb-chat-name">${r}</span>
        ${l&&o`<span class="sb-chat-sub">${l}</span>`}
      </span>
    </a>
    <${De} label="Chat options" size=${16} buttonClass="icon-btn small" items=${[!i&&{label:"New chat",icon:"message-square-plus",onClick:()=>Ee(s.id)},!i&&{label:"View character",icon:"user-round",onClick:()=>E(`/character/${s.id}`)},{label:"Delete chat",icon:"trash-2",danger:!0,onClick:u}]} />
  </div>`}function Hs(){let e=A.root;if(!e)return;let t=e.ownerDocument;t.fullscreenElement?t.exitFullscreen().catch(()=>{}):e.requestFullscreen&&e.requestFullscreen().catch(()=>B("Full screen is not available here","error"))}function Ns(){let e=O(),{path:t}=nt(),a=t.startsWith("/chat/")?t.split("/")[2]:null,n=Is(e.chats,a),i=e.chats.find(p=>p.id===a),s=i&&i.member_ids.length===1?i.member_ids[0]:null,r=e.status||{},l=[{label:"Character",hint:"Design a personality and start chatting",icon:"user-plus",onClick:()=>E("/create")},{label:"Group chat",hint:"Chat with several characters at once",icon:"users",onClick:()=>E("/group/new")},{label:"Persona",hint:"Who you are when you chat",icon:"circle-user-round",onClick:()=>be({title:"Create a persona",render:()=>o`<${Ge} />`})},"-",{label:"Import character card",hint:"PNG or JSON (Tavern V1/V2/V3)",icon:"upload",onClick:zt}],u=(p,h,d)=>o`<a href=${p} onClick=${m=>ae(m,p)}
    class=${C("sb-nav",(p==="/"?t==="/":t.startsWith(p))&&"active")}><${f} name=${h} size=${19} /><span>${d}</span></a>`,c=e.profile.display_name||e.profile.username;return o`<aside class=${C("sidebar",e.sidebarOpen&&"open")} aria-label="Sidebar">
    <div class="sb-top">
      <a href="/" class="brand" onClick=${p=>ae(p,"/")}>${e.appName}</a>
      <div class="row">
        ${A.embedded&&o`<button class="icon-btn" aria-label=${e.fullscreen?"Exit full screen":"Full screen"} title=${e.fullscreen?"Exit full screen":"Full screen"}
          onClick=${Hs}><${f} name=${e.fullscreen?"minimize-2":"maximize-2"} size=${18} /></button>`}
        <button class="icon-btn" aria-label="Close sidebar" title="Close sidebar" onClick=${()=>R({sidebarOpen:!1})}>
          <${f} name="panel-left-close" size=${19} /></button>
      </div>
    </div>
    <div class="sb-create">
      <${De} icon="plus" text="Create" label="Create" buttonClass="create-btn" align="left" items=${l} size=${18} />
    </div>
    <nav class="sb-navs">
      ${u("/","compass","Discover")}
      ${u("/search","search","Search")}
    </nav>
    <div class="sb-chats" aria-label="Recent chats">
      ${n.length>0&&o`<div class="sb-group-title">Recent</div>`}
      ${n.map(p=>o`<${Ds} key=${p.key} row=${p}
        active=${p.group?p.chat.id===a:p.members[0].id===s} />`)}
      ${!n.length&&o`<div class="sb-empty">Your chats will appear here.</div>`}
    </div>
    <div class="sb-bottom">
      <a href="/settings#model" onClick=${p=>ae(p,"/settings#model")} class=${C("model-pill",r.ready?"ready":"loading")}
        title=${r.ready?`Model ready (${r.backend})`:r.error||"Waiting for the model server"}>
        <span class="dot"></span><span class="model-name">${r.label||r.model||"Model"}</span>
        <span class="model-state">${r.ready?"Ready":"Loading…"}</span>
      </a>
      <div class="sb-user">
        <a href="/profile" class="sb-user-link" onClick=${p=>ae(p,"/profile")}>
          <${H} src=${e.profile.avatar} name=${c} size=${32} />
          <span class="sb-user-name">${c}</span>
        </a>
        <${De} icon="settings" label="Account and settings" up=${!0} items=${[{label:"Profile",icon:"user",onClick:()=>E("/profile")},{label:"Personas",icon:"circle-user-round",onClick:()=>E("/profile?tab=personas")},{label:"Settings",icon:"settings",onClick:()=>E("/settings")},"-",{label:e.prefs.theme==="light"?"Dark theme":"Light theme",icon:e.prefs.theme==="light"?"moon":"sun",onClick:()=>de({theme:e.prefs.theme==="light"?"dark":"light"})}]} />
      </div>
    </div>
  </aside>`}function Os(){let{path:e,query:t}=nt(),a=e.split("/").filter(Boolean);return a[0]==="chat"&&a[1]?o`<${pn} key=${a[1]} chatId=${a[1]} />`:a[0]==="character"&&a[1]?o`<${_n} key=${a[1]} id=${a[1]} />`:a[0]==="talk"&&a[1]?o`<${Us} key=${a[1]} id=${a[1]} fresh=${t.get("new")==="1"} />`:a[0]==="create"?o`<${oa} key="new" />`:a[0]==="edit"&&a[1]?o`<${oa} key=${a[1]} id=${a[1]} />`:a[0]==="group"?o`<${yn} preselect=${t.get("with")} />`:a[0]==="profile"?o`<${ln} tab=${t.get("tab")||"characters"} />`:a[0]==="settings"?o`<${gn} />`:a[0]==="search"?o`<${$n} q=${t.get("q")||""} />`:o`<${mn} />`}function Us({id:e,fresh:t}){return N(()=>{Oe(e,{fresh:t,replace:!0})},[e]),o`<div class="page-center"><${ee} size=${28} /></div>`}function Bs(){let e=O();return N(()=>{let t=A.root,a=at(),n=new ResizeObserver(()=>{let s=at();s!==a&&R({sidebarOpen:!s}),a=s});t&&n.observe(t);let i=()=>{let s=t&&t.getRootNode?t.getRootNode():document,r=s.fullscreenElement!==void 0?s.fullscreenElement:document.fullscreenElement;R({fullscreen:!!t&&r===t})};return document.addEventListener("fullscreenchange",i),()=>{n.disconnect(),document.removeEventListener("fullscreenchange",i)}},[]),e.ready?e.authRequired?o`<${Rs} /><${ta} />`:e.bootError?o`<div class="page-center"><div class="empty"><div class="empty-title">Waiting for the chat server</div>
      <div class="empty-body">${e.bootError}</div>
      <div class="empty-body boot-retry"><${ee} size=${16} /> Trying again every few seconds</div>
      <button class="btn" onClick=${()=>{R({bootError:null,ready:!1}),At()}}>Retry now</button>
      </div></div>`:o`<div class=${C("layout",e.sidebarOpen&&"sb-open")}>
    <${Ns} />
    <div class="sb-backdrop" onClick=${()=>R({sidebarOpen:!1})}></div>
    ${!e.sidebarOpen&&o`<button class="icon-btn sb-open-btn" aria-label="Open sidebar" title="Open sidebar"
      onClick=${()=>R({sidebarOpen:!0})}><${f} name="panel-left-open" size=${19} /></button>`}
    <main class="main">
      <${Os} />
    </main>
  </div>
  <${Za} />
  <${ta} />`:o`<div class="page-center"><${ee} size=${28} /></div>`}function ca(e,{embedded:t=!1,fetch:a}={}){if(Jt({root:e,embedded:!!t,...a?{fetch:a}:{}}),t)for(let n of["keydown","keyup","keypress"])e.addEventListener(n,i=>i.stopPropagation());return R({sidebarOpen:!at()}),Mt(),gt(o`<${Bs} />`,e),At().then(()=>{clearTimeout(Pt),Pt=setTimeout(wn,3e3)}),()=>{clearTimeout(Pt),clearTimeout(la),gt(null,e)}}var qs=0;function Fs(e){return e?e instanceof Uint8Array?e.slice():e instanceof DataView?new Uint8Array(e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength)):ArrayBuffer.isView(e)?new Uint8Array(e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength)):new Uint8Array(e.slice(0)):new Uint8Array(0)}async function js(e){if(e==null)return[];if(typeof e=="string")return[new TextEncoder().encode(e).buffer];if(e instanceof Blob)return[await e.arrayBuffer()];if(e instanceof ArrayBuffer)return[e];if(ArrayBuffer.isView(e))return[e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength)];if(e instanceof URLSearchParams)return[new TextEncoder().encode(e.toString()).buffer];throw new TypeError("Unsupported request body for the notebook bridge")}function Vs(e){let t={};if(!e)return t;if(e instanceof Headers)e.forEach((a,n)=>{t[n]=a});else for(let[a,n]of Object.entries(e))t[a]=String(n);return t}function Cn(e){let t=new Map,a=(i,s)=>{if(!i||i.ns!=="cc"||!i.id)return;let r=t.get(i.id);if(r){if(i.t==="head")r.head=!0,r.resolve(new Response(r.stream,{status:i.status,statusText:i.statusText||"",headers:i.headers||{}}));else if(i.t==="chunk")try{r.controller.enqueue(Fs(s&&s[0]))}catch{}else if(i.t==="end"){t.delete(i.id);try{r.controller.close()}catch{}}else if(i.t==="error"){t.delete(i.id);let l=new TypeError(i.error||"Request failed");if(!r.head)r.reject(l);else try{r.controller.error(l)}catch{}}}};e.on("msg:custom",a);async function n(i,s={}){let r=`r${Date.now().toString(36)}${(++qs).toString(36)}`,l=(s.method||"GET").toUpperCase(),u=Vs(s.headers),c=await js(s.body);if(typeof i!="string"&&(i=String(i)),!i.startsWith("/"))throw new TypeError("The notebook bridge only serves app-relative URLs");return new Promise((p,h)=>{let d,m=new ReadableStream({start(v){d=v},cancel(){t.has(r)&&(t.delete(r),e.send({ns:"cc",t:"abort",id:r}))}}),g={resolve:p,reject:h,controller:d,stream:m,head:!1};if(t.set(r,g),s.signal){let v=()=>{if(!t.has(r))return;t.delete(r),e.send({ns:"cc",t:"abort",id:r});let k=new DOMException("The request was aborted.","AbortError");if(!g.head)h(k);else try{d.error(k)}catch{}};if(s.signal.aborted)return v();s.signal.addEventListener("abort",v,{once:!0})}e.send({ns:"cc",t:"req",id:r,method:l,url:i,headers:u},void 0,c)})}return n.dispose=()=>{e.off("msg:custom",a);for(let i of t.values()){let s=new TypeError("The notebook widget was closed");if(!i.head)i.reject(s);else try{i.controller.error(s)}catch{}}t.clear()},n}var ur={render({model:e,el:t}){if(!e)return t.classList.add("cc-root"),ca(t);let a=document.createElement("div");a.className="cc-root cc-embedded",a.style.setProperty("--cc-height",e.get("height")||"820px"),t.appendChild(a);let n=Cn(e),i=ca(a,{embedded:!0,fetch:n});return()=>{i(),n.dispose(),a.remove()}}};export{ur as default};
