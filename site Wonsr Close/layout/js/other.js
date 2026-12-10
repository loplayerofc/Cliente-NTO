
if(!window.console) {
	var console = {
		log: function() {
			// Prevent stupid browsers from doing stupid things
			// *cough* Internet Explorer *cough*
		}
	};
}
		
function getCookie(c_name) {
	var i, x, y, ARRcookies = document.cookie.split(";");

	for(i = 0; i < ARRcookies.length;i++) {
		x = ARRcookies[i].substr(0,ARRcookies[i].indexOf("="));
		y = ARRcookies[i].substr(ARRcookies[i].indexOf("=")+1);
		x = x.replace(/^\s+|\s+$/g,"");
					
		if(x == c_name) {
			return unescape(y);
		}
	}
}

function setCookie(c_name,value,exdays) {
	var exdate = new Date();
	exdate.setDate(exdate.getDate() + exdays);
	var c_value = escape(value) + ((exdays == null) ? "" : "; expires="+exdate.toUTCString());
	document.cookie = c_name + "=" + c_value;
}

var Config = {
	URL: "localhost/",			
	image_path: "layout/images/",
	CSRF: getCookie('csrf_cookie_name'),
	language: "english",

	UseFusionTooltip: 1,

	Slider: {
		interval: 5000,
		effect: "",
		id: "slider_bg"
	},
				
	voteReminder: 0,

	Theme: {
		next: "",
		previous: ""
	}
};

var scripts = [
	"layout/js/ui.js",
	"layout/js/fusioneditor.js",
	"layout/js/flux.min.js",
	"layout/js/jquery.placeholder.min.js",
	"layout/js/jquery.sort.js",
	"layout/js/jquery.transit.min.js",
	"layout/js/language.js",
	"layout/js/ajax.js"			];

if(typeof JSON == "undefined") {
	scripts.push("application/js/json2.js");
}

require(scripts, function() {
	$(document).ready(function() {
		Language.set("null");
		UI.initialize();
		Router.loadedCSS.push("modules/news/css/news.html");
		Router.loadedJS.push("modules/news/js/ajax.html");
	});
});