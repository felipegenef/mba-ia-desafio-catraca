# Painel
Agregar tickets pelo ID do evento autorizado em inventory. Somar centavos históricos de confirmados, incluindo utilizados. Contar entradas apenas de confirmados. Exibir seis métricas em português inclusive sem vendas.

panel.js usa LEFT JOIN para incluir eventos vazios. O painel usa a disponibilidade de inventory e agrega vendas por ID, sem consultar o preço atual.
