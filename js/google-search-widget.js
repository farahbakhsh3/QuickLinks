(function(global){"use strict";
function buildSearchUrl(value){const query=String(value??"").trim();if(!query)return null;return "https://www.google.com/search?q="+encodeURIComponent(query);}
function init({document=global.document,location=global.location}={}){const form=document?.getElementById("googleSearchForm"),input=document?.getElementById("googleSearchInput");if(!form||!input||typeof form.addEventListener!=="function")return false;if(form.dataset.googleSearchBound==="true")return true;form.dataset.googleSearchBound="true";form.addEventListener("submit",event=>{event.preventDefault();const url=buildSearchUrl(input.value);if(url)location.assign(url);});return true;}
global.GoogleSearchWidget=Object.freeze({buildSearchUrl,init});
})(globalThis);
