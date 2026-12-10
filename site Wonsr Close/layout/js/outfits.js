var slc = 0;

function selectoutfit(outfitid){
	$('.outfit_cls_slc').attr('class','outfit_cls');
	$('#i' + outfitid).attr('class','outfit_cls_slc');
	
	$('.outfit_blc_slc').attr('class','outfit_blc');
	$('#b' + outfitid).attr('class','outfit_blc_slc');
	
	$("#outfit_id").attr('value',outfitid);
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