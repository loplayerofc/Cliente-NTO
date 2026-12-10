				</div>
				
			<footer>

			</footer>
		</section>
		</div>
	
	<script src="https://cdn.jsdelivr.net/npm/@widgetbot/crate@3" async defer>
  new Crate({
    server: '518959017956212736',
    channel: '518959017956212738'
  })
</script>
		<div id="footerdown">
					<div id="rodape">
				<center>&copy; <?php echo $config['site_title'],' ', date("Y");?>.<br>
				<?php
					$time = microtime();
					$time = explode(' ', $time);
					$time = $time[1] + $time[0];
					$finish = $time;
					$total_time = round(($finish - $start), 4);
					echo ' Pagina Carregada em '. $total_time .' segundos ';
				?>
				| Layout modificado por <a>Scroll.z</a>
				  <div id="perceiria"><a href="https://www.facebook.com/groups/animeotslist/?epa=SEARCH_BOX"><p>Apoiadores:</p><br/><img src="https://i.imgur.com/Do2kRmF.jpg" alt="Apoiadores" width="490" height="120" style="border-image: 70;"></a></div>
				  </div>
		</div>
		<!-- Loading all scripts at bottom for faster loading :) -->
		<script src="layout/js/html5shiv.js"></script>
		<script type="text/javascript" src="layout/js/jquery.min.js"></script>
		<script type="text/javascript">var isIE = false;</script>
		<!--[if IE]><script type="text/javascript">isIE = true;</script><![endif]-->
		<script type="text/javascript" src="layout/js/router.js"></script>
		<script type="text/javascript" src="layout/js/require.js"></script>
		<script type="text/javascript" src="layout/js/other.js"></script>
	</body>
</html>
