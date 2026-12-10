var slc = 0;

function selectpdt(pdtid){
	$('.pdt_cls_slc').attr('class','pdt_cls');
	$('#i' + pdtid).attr('class','pdt_cls_slc');
	
	$('.pdt_blc_slc').attr('class','pdt_blc');
	$('#b' + pdtid).attr('class','pdt_blc_slc');
	
	$("#pdt_id").attr('value',pdtid);
	slc = 1;
	
	if($("#ckb_obs").is(':checked')){
		$('#Button').removeAttr("disabled");
	}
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