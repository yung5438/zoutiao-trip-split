import{g as ue,a as pe,b as fe,F as he,c as ge,L as me,d as Ee,C as _e,r as $,e as ve,f as ye}from"./index-D-ThXTy6.js";function C(e){return this instanceof C?(this.v=e,this):new C(e)}function Oe(e,t,n){if(!Symbol.asyncIterator)throw new TypeError("Symbol.asyncIterator is not defined.");var o=n.apply(e,t||[]),i,s=[];return i=Object.create((typeof AsyncIterator=="function"?AsyncIterator:Object).prototype),a("next"),a("throw"),a("return",r),i[Symbol.asyncIterator]=function(){return this},i;function r(p){return function(h){return Promise.resolve(h).then(p,f)}}function a(p,h){o[p]&&(i[p]=function(E){return new Promise(function(O,_){s.push([p,E,O,_])>1||d(p,E)})},h&&(i[p]=h(i[p])))}function d(p,h){try{c(o[p](h))}catch(E){m(s[0][3],E)}}function c(p){p.value instanceof C?Promise.resolve(p.value.v).then(u,f):m(s[0][2],p)}function u(p){d("next",p)}function f(p){d("throw",p)}function m(p,h){p(h),s.shift(),s.length&&d(s[0][0],s[0][1])}}var j="@firebase/ai",D="1.4.1";/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const I="AI",B="us-central1",be="https://firebasevertexai.googleapis.com",Te="v1beta",F=D,Ie="gl-js",Se=180*1e3;/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Y=["user","model","function","system"];var H;(function(e){e.HARM_CATEGORY_HATE_SPEECH="HARM_CATEGORY_HATE_SPEECH",e.HARM_CATEGORY_SEXUALLY_EXPLICIT="HARM_CATEGORY_SEXUALLY_EXPLICIT",e.HARM_CATEGORY_HARASSMENT="HARM_CATEGORY_HARASSMENT",e.HARM_CATEGORY_DANGEROUS_CONTENT="HARM_CATEGORY_DANGEROUS_CONTENT"})(H||(H={}));var V;(function(e){e.BLOCK_LOW_AND_ABOVE="BLOCK_LOW_AND_ABOVE",e.BLOCK_MEDIUM_AND_ABOVE="BLOCK_MEDIUM_AND_ABOVE",e.BLOCK_ONLY_HIGH="BLOCK_ONLY_HIGH",e.BLOCK_NONE="BLOCK_NONE",e.OFF="OFF"})(V||(V={}));var K;(function(e){e.SEVERITY="SEVERITY",e.PROBABILITY="PROBABILITY"})(K||(K={}));var q;(function(e){e.NEGLIGIBLE="NEGLIGIBLE",e.LOW="LOW",e.MEDIUM="MEDIUM",e.HIGH="HIGH"})(q||(q={}));var N;(function(e){e.HARM_SEVERITY_NEGLIGIBLE="HARM_SEVERITY_NEGLIGIBLE",e.HARM_SEVERITY_LOW="HARM_SEVERITY_LOW",e.HARM_SEVERITY_MEDIUM="HARM_SEVERITY_MEDIUM",e.HARM_SEVERITY_HIGH="HARM_SEVERITY_HIGH",e.HARM_SEVERITY_UNSUPPORTED="HARM_SEVERITY_UNSUPPORTED"})(N||(N={}));var J;(function(e){e.SAFETY="SAFETY",e.OTHER="OTHER",e.BLOCKLIST="BLOCKLIST",e.PROHIBITED_CONTENT="PROHIBITED_CONTENT"})(J||(J={}));var k;(function(e){e.STOP="STOP",e.MAX_TOKENS="MAX_TOKENS",e.SAFETY="SAFETY",e.RECITATION="RECITATION",e.OTHER="OTHER",e.BLOCKLIST="BLOCKLIST",e.PROHIBITED_CONTENT="PROHIBITED_CONTENT",e.SPII="SPII",e.MALFORMED_FUNCTION_CALL="MALFORMED_FUNCTION_CALL"})(k||(k={}));var W;(function(e){e.AUTO="AUTO",e.ANY="ANY",e.NONE="NONE"})(W||(W={}));var X;(function(e){e.MODALITY_UNSPECIFIED="MODALITY_UNSPECIFIED",e.TEXT="TEXT",e.IMAGE="IMAGE",e.VIDEO="VIDEO",e.AUDIO="AUDIO",e.DOCUMENT="DOCUMENT"})(X||(X={}));/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var v;(function(e){e.STRING="string",e.NUMBER="number",e.INTEGER="integer",e.BOOLEAN="boolean",e.ARRAY="array",e.OBJECT="object"})(v||(v={}));/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var z;(function(e){e.BLOCK_LOW_AND_ABOVE="block_low_and_above",e.BLOCK_MEDIUM_AND_ABOVE="block_medium_and_above",e.BLOCK_ONLY_HIGH="block_only_high",e.BLOCK_NONE="block_none"})(z||(z={}));var Q;(function(e){e.BLOCK_ALL="dont_allow",e.ALLOW_ADULT="allow_adult",e.ALLOW_ALL="allow_all"})(Q||(Q={}));var Z;(function(e){e.SQUARE="1:1",e.LANDSCAPE_3x4="3:4",e.PORTRAIT_4x3="4:3",e.LANDSCAPE_16x9="16:9",e.PORTRAIT_9x16="9:16"})(Z||(Z={}));/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const y={VERTEX_AI:"VERTEX_AI",GOOGLE_AI:"GOOGLE_AI"};/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class se{constructor(t){this.backendType=t}}class A extends se{constructor(){super(y.GOOGLE_AI)}}class M extends se{constructor(t=B){super(y.VERTEX_AI),t?this.location=t:this.location=B}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ce{constructor(t,n,o,i){this.app=t,this.backend=n;const s=i==null?void 0:i.getImmediate({optional:!0}),r=o==null?void 0:o.getImmediate({optional:!0});this.auth=r||null,this.appCheck=s||null,n instanceof M?this.location=n.location:this.location=""}_delete(){return Promise.resolve()}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class l extends he{constructor(t,n,o){const i=I,s=`${i}/${t}`,r=`${i}: ${n} (${s})`;super(t,r),this.code=t,this.customErrorData=o,Error.captureStackTrace&&Error.captureStackTrace(this,l),Object.setPrototypeOf(this,l.prototype),this.toString=()=>r}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Re(e){if(e instanceof A)return`${I}/googleai`;if(e instanceof M)return`${I}/vertexai/${e.location}`;throw new l("error",`Invalid backend: ${JSON.stringify(e.backendType)}`)}function Ae(e){const t=e.split("/");if(t[0]!==I)throw new l("error",`Invalid instance identifier, unknown prefix '${t[0]}'`);switch(t[1]){case"vertexai":const o=t[2];if(!o)throw new l("error",`Invalid instance identifier, unknown location '${e}'`);return new M(o);case"googleai":return new A;default:throw new l("error",`Invalid instance identifier string: '${e}'`)}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class S{constructor(t,n){var o,i,s,r,a,d;if(!((i=(o=t.app)===null||o===void 0?void 0:o.options)===null||i===void 0)&&i.apiKey)if(!((r=(s=t.app)===null||s===void 0?void 0:s.options)===null||r===void 0)&&r.projectId)if(!((d=(a=t.app)===null||a===void 0?void 0:a.options)===null||d===void 0)&&d.appId){if(this._apiSettings={apiKey:t.app.options.apiKey,project:t.app.options.projectId,appId:t.app.options.appId,automaticDataCollectionEnabled:t.app.automaticDataCollectionEnabled,location:t.location,backend:t.backend},ge(t.app)&&t.app.settings.appCheckToken){const c=t.app.settings.appCheckToken;this._apiSettings.getAppCheckToken=()=>Promise.resolve({token:c})}else t.appCheck&&(this._apiSettings.getAppCheckToken=()=>t.appCheck.getToken());t.auth&&(this._apiSettings.getAuthToken=()=>t.auth.getToken()),this.model=S.normalizeModelName(n,this._apiSettings.backend.backendType)}else throw new l("no-app-id",'The "appId" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid app ID.');else throw new l("no-project-id",'The "projectId" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid project ID.');else throw new l("no-api-key",'The "apiKey" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid API key.')}static normalizeModelName(t,n){return n===y.GOOGLE_AI?S.normalizeGoogleAIModelName(t):S.normalizeVertexAIModelName(t)}static normalizeGoogleAIModelName(t){return`models/${t}`}static normalizeVertexAIModelName(t){let n;return t.includes("/")?t.startsWith("models/")?n=`publishers/google/${t}`:n=t:n=`publishers/google/models/${t}`,n}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const T=new me("@firebase/vertexai");/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var R;(function(e){e.GENERATE_CONTENT="generateContent",e.STREAM_GENERATE_CONTENT="streamGenerateContent",e.COUNT_TOKENS="countTokens",e.PREDICT="predict"})(R||(R={}));class re{constructor(t,n,o,i,s){this.model=t,this.task=n,this.apiSettings=o,this.stream=i,this.requestOptions=s}toString(){const t=new URL(this.baseUrl);return t.pathname=`/${this.apiVersion}/${this.modelPath}:${this.task}`,t.search=this.queryParams.toString(),t.toString()}get baseUrl(){var t;return((t=this.requestOptions)===null||t===void 0?void 0:t.baseUrl)||be}get apiVersion(){return Te}get modelPath(){if(this.apiSettings.backend instanceof A)return`projects/${this.apiSettings.project}/${this.model}`;if(this.apiSettings.backend instanceof M)return`projects/${this.apiSettings.project}/locations/${this.apiSettings.backend.location}/${this.model}`;throw new l("error",`Invalid backend: ${JSON.stringify(this.apiSettings.backend)}`)}get queryParams(){const t=new URLSearchParams;return this.stream&&t.set("alt","sse"),t}}function we(){const e=[];return e.push(`${Ie}/${F}`),e.push(`fire/${F}`),e.join(" ")}async function Ne(e){const t=new Headers;if(t.append("Content-Type","application/json"),t.append("x-goog-api-client",we()),t.append("x-goog-api-key",e.apiSettings.apiKey),e.apiSettings.automaticDataCollectionEnabled&&t.append("X-Firebase-Appid",e.apiSettings.appId),e.apiSettings.getAppCheckToken){const n=await e.apiSettings.getAppCheckToken();n&&(t.append("X-Firebase-AppCheck",n.token),n.error&&T.warn(`Unable to obtain a valid App Check token: ${n.error.message}`))}if(e.apiSettings.getAuthToken){const n=await e.apiSettings.getAuthToken();n&&t.append("Authorization",`Firebase ${n.accessToken}`)}return t}async function ke(e,t,n,o,i,s){const r=new re(e,t,n,o,s);return{url:r.toString(),fetchOptions:{method:"POST",headers:await Ne(r),body:i}}}async function x(e,t,n,o,i,s){const r=new re(e,t,n,o,s);let a,d;try{const c=await ke(e,t,n,o,i,s),u=(s==null?void 0:s.timeout)!=null&&s.timeout>=0?s.timeout:Se,f=new AbortController;if(d=setTimeout(()=>f.abort(),u),c.fetchOptions.signal=f.signal,a=await fetch(c.url,c.fetchOptions),!a.ok){let m="",p;try{const h=await a.json();m=h.error.message,h.error.details&&(m+=` ${JSON.stringify(h.error.details)}`,p=h.error.details)}catch{}throw a.status===403&&p.some(h=>h.reason==="SERVICE_DISABLED")&&p.some(h=>{var E,O;return(O=(E=h.links)===null||E===void 0?void 0:E[0])===null||O===void 0?void 0:O.description.includes("Google developers console API activation")})?new l("api-not-enabled",`The Firebase AI SDK requires the Firebase AI API ('firebasevertexai.googleapis.com') to be enabled in your Firebase project. Enable this API by visiting the Firebase Console at https://console.firebase.google.com/project/${r.apiSettings.project}/genai/ and clicking "Get started". If you enabled this API recently, wait a few minutes for the action to propagate to our systems and then retry.`,{status:a.status,statusText:a.statusText,errorDetails:p}):new l("fetch-error",`Error fetching from ${r}: [${a.status} ${a.statusText}] ${m}`,{status:a.status,statusText:a.statusText,errorDetails:p})}}catch(c){let u=c;throw c.code!=="fetch-error"&&c.code!=="api-not-enabled"&&c instanceof Error&&(u=new l("error",`Error fetching from ${r.toString()}: ${c.message}`),u.stack=c.stack),u}finally{d&&clearTimeout(d)}return a}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function L(e){return e.candidates&&!e.candidates[0].hasOwnProperty("index")&&(e.candidates[0].index=0),Le(e)}function Le(e){return e.text=()=>{if(e.candidates&&e.candidates.length>0){if(e.candidates.length>1&&T.warn(`This response had ${e.candidates.length} candidates. Returning text from the first candidate only. Access response.candidates directly to use the other candidates.`),w(e.candidates[0]))throw new l("response-error",`Response error: ${b(e)}. Response body stored in error.response`,{response:e});return Me(e)}else if(e.promptFeedback)throw new l("response-error",`Text not available. ${b(e)}`,{response:e});return""},e.inlineDataParts=()=>{if(e.candidates&&e.candidates.length>0){if(e.candidates.length>1&&T.warn(`This response had ${e.candidates.length} candidates. Returning data from the first candidate only. Access response.candidates directly to use the other candidates.`),w(e.candidates[0]))throw new l("response-error",`Response error: ${b(e)}. Response body stored in error.response`,{response:e});return De(e)}else if(e.promptFeedback)throw new l("response-error",`Data not available. ${b(e)}`,{response:e})},e.functionCalls=()=>{if(e.candidates&&e.candidates.length>0){if(e.candidates.length>1&&T.warn(`This response had ${e.candidates.length} candidates. Returning function calls from the first candidate only. Access response.candidates directly to use the other candidates.`),w(e.candidates[0]))throw new l("response-error",`Response error: ${b(e)}. Response body stored in error.response`,{response:e});return Pe(e)}else if(e.promptFeedback)throw new l("response-error",`Function call not available. ${b(e)}`,{response:e})},e}function Me(e){var t,n,o,i;const s=[];if(!((n=(t=e.candidates)===null||t===void 0?void 0:t[0].content)===null||n===void 0)&&n.parts)for(const r of(i=(o=e.candidates)===null||o===void 0?void 0:o[0].content)===null||i===void 0?void 0:i.parts)r.text&&s.push(r.text);return s.length>0?s.join(""):""}function Pe(e){var t,n,o,i;const s=[];if(!((n=(t=e.candidates)===null||t===void 0?void 0:t[0].content)===null||n===void 0)&&n.parts)for(const r of(i=(o=e.candidates)===null||o===void 0?void 0:o[0].content)===null||i===void 0?void 0:i.parts)r.functionCall&&s.push(r.functionCall);if(s.length>0)return s}function De(e){var t,n,o,i;const s=[];if(!((n=(t=e.candidates)===null||t===void 0?void 0:t[0].content)===null||n===void 0)&&n.parts)for(const r of(i=(o=e.candidates)===null||o===void 0?void 0:o[0].content)===null||i===void 0?void 0:i.parts)r.inlineData&&s.push(r);if(s.length>0)return s}const Ge=[k.RECITATION,k.SAFETY];function w(e){return!!e.finishReason&&Ge.includes(e.finishReason)}function b(e){var t,n,o;let i="";if((!e.candidates||e.candidates.length===0)&&e.promptFeedback)i+="Response was blocked",!((t=e.promptFeedback)===null||t===void 0)&&t.blockReason&&(i+=` due to ${e.promptFeedback.blockReason}`),!((n=e.promptFeedback)===null||n===void 0)&&n.blockReasonMessage&&(i+=`: ${e.promptFeedback.blockReasonMessage}`);else if(!((o=e.candidates)===null||o===void 0)&&o[0]){const s=e.candidates[0];w(s)&&(i+=`Candidate was blocked due to ${s.finishReason}`,s.finishMessage&&(i+=`: ${s.finishMessage}`))}return i}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ae(e){var t,n;if((t=e.safetySettings)===null||t===void 0||t.forEach(o=>{if(o.method)throw new l("unsupported","SafetySetting.method is not supported in the the Gemini Developer API. Please remove this property.")}),!((n=e.generationConfig)===null||n===void 0)&&n.topK){const o=Math.round(e.generationConfig.topK);o!==e.generationConfig.topK&&(T.warn("topK in GenerationConfig has been rounded to the nearest integer to match the format for requests to the Gemini Developer API."),e.generationConfig.topK=o)}return e}function U(e){return{candidates:e.candidates?Ue(e.candidates):void 0,prompt:e.promptFeedback?$e(e.promptFeedback):void 0,usageMetadata:e.usageMetadata}}function xe(e,t){return{generateContentRequest:Object.assign({model:t},e)}}function Ue(e){const t=[];let n;return t&&e.forEach(o=>{var i;let s;if(o.citationMetadata&&(s={citations:o.citationMetadata.citationSources}),o.safetyRatings&&(n=o.safetyRatings.map(a=>{var d,c,u;return Object.assign(Object.assign({},a),{severity:(d=a.severity)!==null&&d!==void 0?d:N.HARM_SEVERITY_UNSUPPORTED,probabilityScore:(c=a.probabilityScore)!==null&&c!==void 0?c:0,severityScore:(u=a.severityScore)!==null&&u!==void 0?u:0})})),!((i=o.content)===null||i===void 0)&&i.parts.some(a=>a==null?void 0:a.videoMetadata))throw new l("unsupported","Part.videoMetadata is not supported in the Gemini Developer API. Please remove this property.");const r={index:o.index,content:o.content,finishReason:o.finishReason,finishMessage:o.finishMessage,safetyRatings:n,citationMetadata:s,groundingMetadata:o.groundingMetadata};t.push(r)}),t}function $e(e){const t=[];return e.safetyRatings.forEach(o=>{var i,s,r;t.push({category:o.category,probability:o.probability,severity:(i=o.severity)!==null&&i!==void 0?i:N.HARM_SEVERITY_UNSUPPORTED,probabilityScore:(s=o.probabilityScore)!==null&&s!==void 0?s:0,severityScore:(r=o.severityScore)!==null&&r!==void 0?r:0,blocked:o.blocked})}),{blockReason:e.blockReason,safetyRatings:t,blockReasonMessage:e.blockReasonMessage}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ee=/^data\: (.*)(?:\n\n|\r\r|\r\n\r\n)/;function je(e,t){const n=e.body.pipeThrough(new TextDecoderStream("utf8",{fatal:!0})),o=Ye(n),[i,s]=o.tee();return{stream:Fe(i,t),response:Be(s,t)}}async function Be(e,t){const n=[],o=e.getReader();for(;;){const{done:i,value:s}=await o.read();if(i){let r=He(n);return t.backend.backendType===y.GOOGLE_AI&&(r=U(r)),L(r)}n.push(s)}}function Fe(e,t){return Oe(this,arguments,function*(){const o=e.getReader();for(;;){const{value:i,done:s}=yield C(o.read());if(s)break;let r;t.backend.backendType===y.GOOGLE_AI?r=L(U(i)):r=L(i),yield yield C(r)}})}function Ye(e){const t=e.getReader();return new ReadableStream({start(o){let i="";return s();function s(){return t.read().then(({value:r,done:a})=>{if(a){if(i.trim()){o.error(new l("parse-failed","Failed to parse stream"));return}o.close();return}i+=r;let d=i.match(ee),c;for(;d;){try{c=JSON.parse(d[1])}catch{o.error(new l("parse-failed",`Error parsing JSON response: "${d[1]}`));return}o.enqueue(c),i=i.substring(d[0].length),d=i.match(ee)}return s()})}}})}function He(e){const t=e[e.length-1],n={promptFeedback:t==null?void 0:t.promptFeedback};for(const o of e)if(o.candidates)for(const i of o.candidates){const s=i.index||0;if(n.candidates||(n.candidates=[]),n.candidates[s]||(n.candidates[s]={index:i.index}),n.candidates[s].citationMetadata=i.citationMetadata,n.candidates[s].finishReason=i.finishReason,n.candidates[s].finishMessage=i.finishMessage,n.candidates[s].safetyRatings=i.safetyRatings,i.content&&i.content.parts){n.candidates[s].content||(n.candidates[s].content={role:i.content.role||"user",parts:[]});const r={};for(const a of i.content.parts){if(a.text!==void 0){if(a.text==="")continue;r.text=a.text}if(a.functionCall&&(r.functionCall=a.functionCall),Object.keys(r).length===0)throw new l("invalid-content","Part should have at least one property, but there are none. This is likely caused by a malformed response from the backend.");n.candidates[s].content.parts.push(r)}}}return n}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ce(e,t,n,o){e.backend.backendType===y.GOOGLE_AI&&(n=ae(n));const i=await x(t,R.STREAM_GENERATE_CONTENT,e,!0,JSON.stringify(n),o);return je(i,e)}async function de(e,t,n,o){e.backend.backendType===y.GOOGLE_AI&&(n=ae(n));const i=await x(t,R.GENERATE_CONTENT,e,!1,JSON.stringify(n),o),s=await Ve(i,e);return{response:L(s)}}async function Ve(e,t){const n=await e.json();return t.backend.backendType===y.GOOGLE_AI?U(n):n}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function le(e){if(e!=null){if(typeof e=="string")return{role:"system",parts:[{text:e}]};if(e.text)return{role:"system",parts:[e]};if(e.parts)return e.role?e:{role:"system",parts:e.parts}}}function G(e){let t=[];if(typeof e=="string")t=[{text:e}];else for(const n of e)typeof n=="string"?t.push({text:n}):t.push(n);return Ke(t)}function Ke(e){const t={role:"user",parts:[]},n={role:"function",parts:[]};let o=!1,i=!1;for(const s of e)"functionResponse"in s?(n.parts.push(s),i=!0):(t.parts.push(s),o=!0);if(o&&i)throw new l("invalid-content","Within a single message, FunctionResponse cannot be mixed with other type of Part in the request for sending chat message.");if(!o&&!i)throw new l("invalid-content","No Content is provided for sending chat message.");return o?t:n}function P(e){let t;return e.contents?t=e:t={contents:[G(e)]},e.systemInstruction&&(t.systemInstruction=le(e.systemInstruction)),t}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const te=["text","inlineData","functionCall","functionResponse"],qe={user:["text","inlineData"],function:["functionResponse"],model:["text","functionCall"],system:["text"]},ne={user:["model"],function:["model"],model:["user","function"],system:[]};function Je(e){let t=null;for(const n of e){const{role:o,parts:i}=n;if(!t&&o!=="user")throw new l("invalid-content",`First Content should be with role 'user', got ${o}`);if(!Y.includes(o))throw new l("invalid-content",`Each item should include role field. Got ${o} but valid roles are: ${JSON.stringify(Y)}`);if(!Array.isArray(i))throw new l("invalid-content","Content should have 'parts' but property with an array of Parts");if(i.length===0)throw new l("invalid-content","Each Content should have at least one part");const s={text:0,inlineData:0,functionCall:0,functionResponse:0};for(const a of i)for(const d of te)d in a&&(s[d]+=1);const r=qe[o];for(const a of te)if(!r.includes(a)&&s[a]>0)throw new l("invalid-content",`Content with role '${o}' can't contain '${a}' part`);if(t&&!ne[o].includes(t.role))throw new l("invalid-content",`Content with role '${o}' can't follow '${t.role}'. Valid previous roles: ${JSON.stringify(ne)}`);t=n}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const oe="SILENT_ERROR";class We{constructor(t,n,o,i){this.model=n,this.params=o,this.requestOptions=i,this._history=[],this._sendPromise=Promise.resolve(),this._apiSettings=t,o!=null&&o.history&&(Je(o.history),this._history=o.history)}async getHistory(){return await this._sendPromise,this._history}async sendMessage(t){var n,o,i,s,r;await this._sendPromise;const a=G(t),d={safetySettings:(n=this.params)===null||n===void 0?void 0:n.safetySettings,generationConfig:(o=this.params)===null||o===void 0?void 0:o.generationConfig,tools:(i=this.params)===null||i===void 0?void 0:i.tools,toolConfig:(s=this.params)===null||s===void 0?void 0:s.toolConfig,systemInstruction:(r=this.params)===null||r===void 0?void 0:r.systemInstruction,contents:[...this._history,a]};let c={};return this._sendPromise=this._sendPromise.then(()=>de(this._apiSettings,this.model,d,this.requestOptions)).then(u=>{var f,m;if(u.response.candidates&&u.response.candidates.length>0){this._history.push(a);const p={parts:((f=u.response.candidates)===null||f===void 0?void 0:f[0].content.parts)||[],role:((m=u.response.candidates)===null||m===void 0?void 0:m[0].content.role)||"model"};this._history.push(p)}else{const p=b(u.response);p&&T.warn(`sendMessage() was unsuccessful. ${p}. Inspect response object for details.`)}c=u}),await this._sendPromise,c}async sendMessageStream(t){var n,o,i,s,r;await this._sendPromise;const a=G(t),d={safetySettings:(n=this.params)===null||n===void 0?void 0:n.safetySettings,generationConfig:(o=this.params)===null||o===void 0?void 0:o.generationConfig,tools:(i=this.params)===null||i===void 0?void 0:i.tools,toolConfig:(s=this.params)===null||s===void 0?void 0:s.toolConfig,systemInstruction:(r=this.params)===null||r===void 0?void 0:r.systemInstruction,contents:[...this._history,a]},c=ce(this._apiSettings,this.model,d,this.requestOptions);return this._sendPromise=this._sendPromise.then(()=>c).catch(u=>{throw new Error(oe)}).then(u=>u.response).then(u=>{if(u.candidates&&u.candidates.length>0){this._history.push(a);const f=Object.assign({},u.candidates[0].content);f.role||(f.role="model"),this._history.push(f)}else{const f=b(u);f&&T.warn(`sendMessageStream() was unsuccessful. ${f}. Inspect response object for details.`)}}).catch(u=>{u.message!==oe&&T.error(u)}),c}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Xe(e,t,n,o){let i="";if(e.backend.backendType===y.GOOGLE_AI){const r=xe(n,t);i=JSON.stringify(r)}else i=JSON.stringify(n);return(await x(t,R.COUNT_TOKENS,e,!1,i,o)).json()}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ze extends S{constructor(t,n,o){super(t,n.model),this.generationConfig=n.generationConfig||{},this.safetySettings=n.safetySettings||[],this.tools=n.tools,this.toolConfig=n.toolConfig,this.systemInstruction=le(n.systemInstruction),this.requestOptions=o||{}}async generateContent(t){const n=P(t);return de(this._apiSettings,this.model,Object.assign({generationConfig:this.generationConfig,safetySettings:this.safetySettings,tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction},n),this.requestOptions)}async generateContentStream(t){const n=P(t);return ce(this._apiSettings,this.model,Object.assign({generationConfig:this.generationConfig,safetySettings:this.safetySettings,tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction},n),this.requestOptions)}startChat(t){return new We(this._apiSettings,this.model,Object.assign({tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,generationConfig:this.generationConfig,safetySettings:this.safetySettings},t),this.requestOptions)}async countTokens(t){const n=P(t);return Xe(this._apiSettings,this.model,n)}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class g{constructor(t){for(const n in t)this[n]=t[n];this.type=t.type,this.nullable=t.hasOwnProperty("nullable")?!!t.nullable:!1}toJSON(){const t={type:this.type};for(const n in this)this.hasOwnProperty(n)&&this[n]!==void 0&&(n!=="required"||this.type===v.OBJECT)&&(t[n]=this[n]);return t}static array(t){return new tt(t,t.items)}static object(t){return new nt(t,t.properties,t.optionalProperties)}static string(t){return new ie(t)}static enumString(t){return new ie(t,t.enum)}static integer(t){return new Qe(t)}static number(t){return new Ze(t)}static boolean(t){return new et(t)}}class Qe extends g{constructor(t){super(Object.assign({type:v.INTEGER},t))}}class Ze extends g{constructor(t){super(Object.assign({type:v.NUMBER},t))}}class et extends g{constructor(t){super(Object.assign({type:v.BOOLEAN},t))}}class ie extends g{constructor(t,n){super(Object.assign({type:v.STRING},t)),this.enum=n}toJSON(){const t=super.toJSON();return this.enum&&(t.enum=this.enum),t}}class tt extends g{constructor(t,n){super(Object.assign({type:v.ARRAY},t)),this.items=n}toJSON(){const t=super.toJSON();return t.items=this.items.toJSON(),t}}class nt extends g{constructor(t,n,o=[]){super(Object.assign({type:v.OBJECT},t)),this.properties=n,this.optionalProperties=o}toJSON(){const t=super.toJSON();t.properties=Object.assign({},this.properties);const n=[];if(this.optionalProperties){for(const o of this.optionalProperties)if(!this.properties.hasOwnProperty(o))throw new l("invalid-schema",`Property "${o}" specified in "optionalProperties" does not exist.`)}for(const o in this.properties)this.properties.hasOwnProperty(o)&&(t.properties[o]=this.properties[o].toJSON(),this.optionalProperties.includes(o)||n.push(o));return n.length>0&&(t.required=n),delete t.optionalProperties,t}}function ot(e=fe(),t={backend:new A}){e=ue(e);const n=pe(e,I),o=Re(t.backend);return n.getImmediate({identifier:o})}function it(e,t,n){if(!t.model)throw new l("no-model","Must provide a model name. Example: getGenerativeModel({ model: 'my-model-name' })");return new ze(e,t,n)}function st(){Ee(new _e(I,(e,{instanceIdentifier:t})=>{if(!t)throw new l("error","AIService instance identifier is undefined.");const n=Ae(t),o=e.getProvider("app").getImmediate(),i=e.getProvider("auth-internal"),s=e.getProvider("app-check-internal");return new Ce(o,n,i,s)},"PUBLIC").setMultipleInstances(!0)),$(j,D),$(j,D,"esm2017")}st();const rt=new Set(ye.map(e=>e.code));async function at(e){return new Promise((t,n)=>{const o=new Image,i=URL.createObjectURL(e);o.onload=()=>{URL.revokeObjectURL(i);const s=1280;let{width:r,height:a}=o;if(r>s||a>s){const m=Math.min(s/r,s/a);r=Math.round(r*m),a=Math.round(a*m)}const d=document.createElement("canvas");d.width=r,d.height=a;const c=d.getContext("2d");if(!c){n(new Error("Canvas context unavailable"));return}c.drawImage(o,0,0,r,a);const f=d.toDataURL("image/jpeg",.8).split(",")[1]??"";t({base64:f,mimeType:"image/jpeg"})},o.onerror=()=>{URL.revokeObjectURL(i),n(new Error("無法讀取圖片檔案"))},o.src=i})}const ct=g.object({properties:{title:g.string({description:"Store name or concise Traditional Chinese description of the purchase (max 20 chars)"}),amount:g.number({description:"Final total amount paid on the receipt (tax included)"}),currency:g.string({description:"3-letter ISO currency code such as JPY, KRW, VND, THB, USD, EUR, TWD, HKD, SGD, CNY, GBP, AUD"}),date:g.string({description:"Receipt date in YYYY-MM-DD format if visible, otherwise empty string"}),receiptNo:g.string({description:"Receipt or invoice number if visible, otherwise empty string"}),items:g.array({items:g.object({properties:{name:g.string(),qty:g.number(),price:g.number()},required:["name","qty","price"]}),description:"Up to 10 key line items on the receipt"})},required:["title","amount","currency"]});async function lt(e,t){var E,O;if(!navigator.onLine)throw new Error("目前處於離線狀態，AI 拍照辨識需要網路連線。");const{base64:n,mimeType:o}=await at(e),i=ot(ve,{backend:new A}),s=it(i,{model:"gemini-2.5-flash",generationConfig:{responseMimeType:"application/json",responseSchema:ct}}),r=["你是一位精通各國收據的旅遊記帳助手。請辨識這張收據照片中的消費資訊：","1. 找出最終「含稅實付總金額」(amount)，不要抓成找零或小計。",`2. 判斷幣別 (currency)，限用三碼英文代號（若無法判斷請回傳 ${t}）。`,"3. 用簡短繁體中文給出「店名或消費名稱」(title，20字以內，例如：一蘭拉麵、Lawson 便利商店)。","4. 若看得到消費日期，轉成 YYYY-MM-DD (date)；若為民國年請加上 1911 轉西元年。","5. 若有發票號碼或收據編號填入 receiptNo，並列出最多 10 項主要品項 (items)。"].join(`
`),d=(await s.generateContent([r,{inlineData:{data:n,mimeType:o}}])).response.text(),c=JSON.parse(d),u=(c.currency??t).toUpperCase().trim(),f=rt.has(u)?u:t,m=typeof c.amount=="number"&&c.amount>0?c.amount:void 0,p=c.date&&/^\d{4}-\d{2}-\d{2}$/.test(c.date.trim())?c.date.trim():void 0,h=Array.isArray(c.items)?c.items.filter(_=>_&&typeof _.name=="string"&&Number.isFinite(_.price)).slice(0,20).map(_=>({name:_.name.trim(),qty:Number.isFinite(_.qty)&&_.qty>0?_.qty:1,price:_.price})):[];return{kind:"ai_receipt",title:((E=c.title)==null?void 0:E.trim())||"收據消費",amount:m,currency:f,date:p,receiptNo:((O=c.receiptNo)==null?void 0:O.trim())||void 0,items:h}}export{lt as analyzeReceiptWithAI};
