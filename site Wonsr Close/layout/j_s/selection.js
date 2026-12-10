var slc = 0;

function selectedpid(pid){
	$('.pdt_cls_slc').attr('class','pid_cls');
	$('#i' + pid).attr('class','pdt_cls_slc');
	
	$('.pdt_blc_slc').attr('class','pid_blc');
	$('#b' + pid).attr('class','pdt_blc_slc');
	
	$("#pdt_id").attr('value',pid);
	slc = 1;
	

		$('#Button').removeAttr("disabled");
		$('#Button').removeAttr("disabled");
}

function chkbox(){
	if($("#ckb_obs").is(':checked')){
		if(slc == 1){
			$('#Button').removeAttr("disabled");
		}
	}else{
		$('#Button').attr('disabled', true);
	}
}