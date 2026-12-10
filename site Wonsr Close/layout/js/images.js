function closeimage(){
	$("#rolltext").slideUp("slow", function(){
		$("#rolls").fadeOut("fast", function(){
			$("#blackback").fadeOut("slow");
			$("#slider_frame").css('z-index', 999);
		});
	});
}

function selectimage(imgid) {
	a = imgid;
	$("#blackback").fadeIn("slow", function(){
		$("#slider_frame").css('z-index', 0);
		$("#rolls").fadeIn("fast", function(){
			$("#rollimage").attr('src','/bijuus/images/' + imgid + '.php');
			$("#rolltext").slideDown("slow");
		});
	});
}

var i1 = 0;

function isdeleted(id){
	if(jQuery.inArray(id, deleted) !== -1){
		i1 = 1;
	}else{
		i1 = 0;
	}
}

function previmage(){
	if(a < maximage){
		$("#rolltext").slideUp("slow", function(){
			while(1 == 1){
				a++;
				isdeleted(a);
				
				if(i1 != 1){
					selectimage(a);
					return;
				}
			}
			
		});
	}else{
		a = maximage;
		selectimage(a);
		return;
	}
}

function nextimage(){
	if(a > minimage){
		$("#rolltext").slideUp("slow", function(){
			while(1 == 1){
				a--;
				isdeleted(a);
				
				if(i1 != 1){
					selectimage(a);
					return;
				}
			}
		});
	}else{
		a = minimage;
		selectimage(a);
		return;
	}
}

var KEYCODE_ESC = 27;
var KEYCODE_LEFT = 37;
var KEYCODE_RIGHT = 39;

$(document).keyup(function(e) {
  if (e.keyCode == KEYCODE_ESC) closeimage();
  if (e.keyCode == KEYCODE_LEFT) previmage();
  if (e.keyCode == KEYCODE_RIGHT) nextimage();
});