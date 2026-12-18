// Stable condition key, rarity (uppercase hides the trophy), names, jokes,
// bilingual evidence and a miniature engraving in a 24-unit viewBox.
export const categories = [
 ['Journal','Diario'],['Calendar','Calendario'],['Geography','Geografía'],
 ['Guided sessions','Meditaciones'],['Quick exercises','Ejercicios'],['Soundscapes','Ambientes'],
 ['Words of Shitdom','Palabras de Shitdom'],['Gallery','Galería'],['Exploration','Exploración'],
 ['Oddities','Rarezas'],['Easter eggs','Huevos de pascua'],['Improbable pairs','Parejas improbables']
];
export const tiers = [['Common','Común'],['Uncommon','Poco común'],['Rare','Raro'],['Epic','Épico'],['Legendary','Legendario']];
const rows = `
journal:1|c|The First Drop|La primera entrega|The archive opens with a splash.|Se inaugura el archivo por todo lo alto.|Log one bowel movement.|Registra una deposición.|M12 2Q-4 21 12 22Q28 21 12 2M8 14q0 4 4 4
journal:10|c|A Short Anthology|Antología breve|Ten volumes. One sitting per volume.|Diez tomos. Cada uno se lee de una sentada.|10 lifetime bowel logs.|10 deposiciones registradas en total.|M4 3h12v17H4zM8 3v17M11 8h3M20 6v15
journal:50|u|Certified Shitter|Cagante colegiado|The stamp is still damp.|El sello aún está húmedo.|50 lifetime bowel logs.|50 deposiciones registradas en total.|M3 3h18v13H3zM7 7h10M7 11h5M14 13l-1 8 4-2 3 2-1-8z
journal:100|r|A Century of Shit|Cien años de suciedad|Historians dispute the first edition.|Los historiadores discuten la primera edición.|100 lifetime bowel logs.|100 deposiciones registradas en total.|M2 8l10-6 10 6zM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20
journal:250|e|Industrial Revolution|Revolución industrial|The mill runs on toast.|La fábrica funciona con tostadas.|250 lifetime bowel logs.|250 deposiciones registradas en total.|M3 21V10l6 4v-4l6 4 1-11h3l2 18zM7 17h3m4 0h3
journal:500|e|Public Enemy No. 2|Enemigo público número dos|Last seen heading south.|Último avistamiento rumbo al sur.|500 lifetime bowel logs.|500 deposiciones registradas en total.|M3 3h18v18H3zM6 10h12l-4-4h-4zM8 13h1m6 0h1M8 17h8
journal:1000|l|The Eternal Throne|El trono eterno|Empires fall. Porcelain endures.|Caen imperios. La loza perdura.|1,000 lifetime bowel logs.|1000 deposiciones registradas en total.|M6 14V3l4 4 2-5 3 5 4-4v11M3 12v5h18v-5M6 17v4m12-4v4
edit|c|Director’s Cut|Versión del director|This time the ending makes sense.|Ahora sí se entiende el final.|Save an edit to a log.|Guarda un cambio en el diario.|M4 20l1-6L17 2l5 5-12 12zM14 5l5 5M14 21h7
blank|c|Stone Face|Ni una palabra|The witness declines to elaborate.|El testigo se acoge al silencio.|A bowel log without notes.|Una deposición sin notas.|M7 3h10l3 17H4zM8 9h2m4 0h2m-6 6h4
mood|c|Weather Report|Parte meteorológico|Localised feelings, moving east.|Emociones dispersas con tendencia a remitir.|Save a mood-only entry.|Registra solo tu ánimo.|M6 16a4 4 0 0 1 0-8a6 6 0 0 1 12 1a4 4 0 1 1 0 7zM8 20h8
both|c|Exit Poll|Encuesta a pie de taza|Both voters were you.|Los dos votantes eras tú.|Record moods before and after a bowel movement.|Registra el ánimo antes y después de una deposición.|M4 11h16v10H4zM8 7l4-5 5 4-4 5M8 15h8
timed|c|Swiss Movement|Maquinaria suiza|No points for speed. Or slowness.|Sin premio por ir deprisa. Ni despacio.|Save a timed bowel log of any length.|Guarda una deposición con cronómetro de cualquier duración.|M5 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0M13 13V9M10 2h6M4 5l2 2
night|C|The Night Shift|Turno de noche|The moon signs the timesheet.|La luna ficha por ti.|A bowel log dated 22:00–05:59 local time.|Una deposición de 22:00 a 05:59, hora local.|M16 3a9 9 0 1 0 5 14Q9 17 16 3
digits|R|In Numerical Order|Todo en orden|Even the clock filed a report.|Hasta el reloj presentó un informe.|A bowel log dated 12:34.|Una deposición a las 12:34.|M3 8h3v9M10 8q6-2 3 4l-3 5h5m3-9q6 2 1 5q5 3-1 4
zero|E|The Witching Hour|La hora bruja|A pumpkin has requested privacy.|Una calabaza pide intimidad.|A bowel log dated 00:00.|Una deposición a las 00:00.|M3 19h18L14 3 8 7l3 1-7 11M8 14h10
incident|R|The 4:20 Incident|El caso de las 4:20|The crisps have no alibi.|Las patatas fritas no tienen coartada.|A bowel log at 04:20 or 16:20.|Una deposición a las 04:20 o las 16:20.|M4 3h16l-2 9 2 9H4l2-9zM8 12l4-4 4 4-4 4z
newyear|U|Happy New Rear|Año nuevo, culo nuevo|A clean slate. Briefly.|Borrón y cuenta nueva. Por un rato.|A bowel log on January 1.|Una deposición el 1 de enero.|M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4
eve|U|Silent Night|Noche de paz|The acoustics disagree.|La acústica opina otra cosa.|A bowel log on December 24.|Una deposición el 24 de diciembre.|M12 2L5 12h3l-5 6h18l-5-6h3zM12 18v4
love|U|Table for One|Mesa para uno|The candle was a practical choice.|La vela era por necesidad.|A bowel log on February 14.|Una deposición el 14 de febrero.|M12 21C-8 7 6 0 12 7C18 0 32 7 12 21
leap|E|Unbudgeted Day|Un día sin presupuesto|Accounting denies this day exists.|Contabilidad niega que exista este día.|A bowel log on February 29, any weekday.|Una deposición el 29 de febrero, caiga cuando caiga.|M3 6h18v15H3zM7 3v6m10-6v6M7 13h10m-5-3v7
home|c|Home Sweet Home|Como en casa|The seat knows your name.|El asiento te tutea.|Log at home.|Registra en casa.|M2 11L12 3l10 8M5 10v11h14V10M10 20v-6h4v6
work|c|Paid to Poop|Por cuenta ajena|Finally, a meeting with an outcome.|Por fin una reunión con resultados.|Log at work.|Registra en el trabajo.|M3 8h18v12H3zM9 8V4h6v4M3 13h18m-9-2v5
public|c|Public Works|Obras públicas|A small contribution to city life.|Una modesta aportación municipal.|Log in a public restroom.|Registra en un baño público.|M3 21V3h18v18M12 3v18M8 11v2m8-2v2
restaurant|u|Compliments to the Chef|Felicita al chef|The second course was private.|El segundo plato fue en privado.|Log at a restaurant or café.|Registra en un restaurante o café.|M4 3v7h6V3M7 3v18M19 3q-7 7-3 11h3zM19 14v7
school|u|Academic Excellence|Matrícula de honor|A thesis in applied gravity.|Una tesis sobre gravedad aplicada.|Log at school or university.|Registra en la escuela o universidad.|M2 9l10-5 10 5-10 5zM6 12v5q6 4 12 0v-5M21 10v8
gym|u|Leg Day|Día de pierna|The bench was oddly shaped.|El banco tenía una forma curiosa.|Log at the gym.|Registra en el gimnasio.|M3 8v8m4-11v14m0-7h10m0-7v14m4-11v8
hotel|u|Room Service|Servicio de habitaciones|One mint. Two towels. No questions.|Un bombón. Dos toallas. Ni preguntas.|Log at a hotel.|Registra en un hotel.|M3 17a9 9 0 0 1 18 0zM2 20h20M12 8V4m-2 0h4
travel|u|In Transit|En tránsito|The luggage arrived separately.|El equipaje llegó por separado.|Log while traveling.|Registra durante un viaje.|M4 7h16v13H4zM9 7V3h6v4M8 10v7m8-7v7M6 21h1m10 0h1
guest|u|Diplomatic Incident|Incidente diplomático|The ambassador asks about the fan.|El embajador pregunta por el extractor.|Log at someone else’s home.|Registra en casa ajena.|M5 22V3q4-3 8 0t8 0v10q-4 3-8 0t-8 0
outdoors|U|The Bear Was Right|El oso tenía razón|The forest declines to comment.|El bosque prefiere no hacer declaraciones.|An outdoors location in the journal.|Una deposición al aire libre.|M4 20Q1 4 21 3Q20 21 4 20L16 9
other|c|Classified|Alto secreto|We accept your version of events.|Daremos por buena tu versión.|Log with the Other location.|Registra en la ubicación «Otro».|M3 7l6-4 4 4h8v13H3zM8 12h8m-8 4h5
places:5|r|The Nomad|Vida nómada|A passport with unusual stamps.|Un pasaporte con sellos peculiares.|Use five location categories.|Usa cinco tipos de ubicación.|M4 4h16v16H4zM7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 7v10M7 12h10
places:10|e|Christopher Colon|Cristóbal Colon|Cartography takes a turn.|La cartografía da un giro intestinal.|Use ten location categories.|Usa diez tipos de ubicación.|M2 18l5 3 10-4 5 3V5l-5-3L7 6 2 3zM7 6v15m10-19v15
sessions:1|c|Enlightened Ass|Trasero iluminado|A little less noise upstairs.|Menos ruido en el piso de arriba.|Finish a guided meditation.|Termina una meditación guiada.|M3 19h18M6 17a6 6 0 0 1 12 0M12 3v4M3 7l3 3m12 0 3-3
let-go|c|Lost Property|Objetos perdidos|Nobody came to collect the tension.|Nadie vino a recoger la tensión.|Finish Let That Shit Go.|Termina Suelta esa mierda.|M5 8Q1 1 9 4l10 10-6 6L3 10zM7 8h1
emotional-flush|c|Drain of Thought|Desagüe mental|A thought went round twice and left.|Una idea dio dos vueltas y se fue.|Finish The Emotional Flush.|Termina La descarga emocional.|M12 12q4 4 5-1T9 6Q0 9 6 17t15-4
return-to-earth|c|Re-entry|Aterrizaje|Gravity kept your reservation.|La gravedad guardó tu reserva.|Finish Return to Earth.|Termina Volver a la Tierra.|M2 12a10 10 0 0 1 20 0zM2 12l10 8 10-8M12 12v8
inner-poop-peace|u|Ceasefire|Alto el fuego|The committee inside your head adjourns.|Se levanta la sesión de tu comité mental.|Finish Inner Poop Peace.|Termina Paz interior, caca exterior.|M12 3v18M4 17l8-7 8 7M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0
sacred-release|c|Holy Shit|Santa paciencia|The incense is doing its best.|El incienso hace lo que puede.|Finish The Sacred Release.|Termina La liberación sagrada.|M3 18h18l-4 3H7zM14 18L6 8M6 5q8 4 8-2
quiet|u|On Mute|Micrófono cerrado|The narrator of your worries took lunch.|La voz de tus dudas salió a comer.|Finish The Quiet Mind.|Termina La mente en calma.|M3 9h4l6-5v16l-6-5H3zM17 9l5 6m0-6-5 6
nothing|u|Mentally Unavailable|Fuera de cobertura|Nothing happened. In full.|No pasó nada. Ni faltó detalle.|Finish A Moment of Nothing.|Termina Un rato sin hacer nada.|M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M6 18L18 6
midnight|u|Pillow Minister|Ministro de la almohada|Cabinet meetings are horizontal.|El consejo se reúne en horizontal.|Finish The Midnight Throne at any hour.|Termina El trono de medianoche a cualquier hora.|M3 5q9 3 18 0l-2 7 2 7q-9-3-18 0l2-7z
guided:8|e|The Monk Who Sold His Toilet|El monje que vendió su váter|The buyer has questions.|El comprador tiene dudas.|Finish all eight guided practices.|Termina las ocho meditaciones guiadas.|M3 10h18l-9-7zM5 10v10h14V10M9 20v-6h6v6
minutes:60|r|An Hour of Nothing|Una hora de nada|An entire hour has gone missing.|Ha desaparecido una hora entera.|60 total guided minutes.|60 minutos guiados en total.|M4 3h16M4 21h16M6 3q0 7 6 9-6 2-6 9m12-18q0 7-6 9 6 2 6 9
minutes:600|l|Supreme Master of Nothing|Gran maestre de la nada|You may now chair the empty chair.|Ya puedes presidir la silla vacía.|600 total guided minutes.|600 minutos guiados en total.|M4 21h16M12 21V10M2 8q10 16 20 0Q12 16 12 2Q12 16 2 8
sessions:10|r|Tenants of the Mind|Piso compartido|Some thoughts finally paid rent.|Algunas ideas ya pagan alquiler.|Finish ten guided sessions.|Termina diez sesiones guiadas.|M5 21V3h14v18zM9 7h1m4 0h1m-6 4h1m4 0h1M10 21v-6h4v6
quick-breathing|c|Air Included|Aire incluido|No assembly required.|No requiere montaje.|Finish Relaxing Breathing.|Termina la respiración relajante.|M2 10h12q7-7-2-6M3 14h15q5 6-2 6
box|c|Square Root of Air|Raíz cuadrada del aire|Geometry finally has a practical use.|Por fin sirve de algo la geometría.|Finish Box Breathing with or without holds.|Termina la respiración cuadrada con o sin pausas.|M4 4h16v16H4zM8 8h8v8H8z
quick-mindfulness|c|Automatic Pilot|Piloto automático|The lungs have been doing this for years.|Los pulmones llevan años ensayando.|Finish Mindful Breathing.|Termina la respiración consciente.|M12 3v7L4 18q-5-3 3-12M12 10l8 8q5-3-3-12
quick-relaxation|c|Union Break|Descanso sindical|Your shoulders have won concessions.|Los hombros ganaron la negociación.|Finish Progressive Muscle Relaxation.|Termina la relajación muscular progresiva.|M3 19q1-9 7-6l4-9 5 2-3 8q8 2 4 6z
ground|c|Five Unpaid Witnesses|Cinco testigos sin sueldo|The senses agree you were here.|Los sentidos confirman tu presencia.|Finish Grounding 5-4-3-2-1.|Termina el ejercicio de anclaje 5-4-3-2-1.|M6 15V6m4 7V3m4 10V4m4 10V7m0 7q-2 15-15-2
scan|c|Customs Check|Control de aduanas|Nothing to declare below the knees.|Nada que declarar bajo las rodillas.|Finish Body Scan.|Termina el escaneo corporal.|M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h20
quick:6|r|Small Plates|Menú de tapas|Six little courses of absolutely fine.|Seis raciones de estar a gusto.|Finish all six quick exercises.|Termina los seis ejercicios rápidos.|M2 12q10-14 20 0-10 14-20 0M7 12q5-6 10 0-5 6-10 0
breaths:1|c|Breathing Installed|Respiración instalada|The free trial lasts a lifetime.|La prueba gratuita dura toda la vida.|Finish a quick breathing practice, including mindful breathing.|Termina un ejercicio de respiración, incluida la consciente.|M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6
breaths:25|e|Professional Oxygen Consumer|Catador de oxígeno|Hints of nitrogen. Long finish.|Notas de nitrógeno. Final largo.|Finish 25 quick breathing practices in total.|Termina 25 ejercicios de respiración en total.|M5 3h14q3 10-7 11Q2 13 5 3M12 14v7M7 21h10M6 8h12
sounds:1|c|Sound Check|Probando, probando|The bathroom has excellent acoustics.|El baño tiene buena acústica.|Play a soundscape.|Reproduce un ambiente.|M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4
sounds:8|r|Side B|Cara B|Please turn the forest over.|Dale la vuelta al bosque.|Play eight different soundscapes.|Reproduce ocho ambientes distintos.|M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0
sounds:16|e|Beethoven’s Bathroom|El baño de Beethoven|An encore in P minor.|Bis en pis menor.|Play all 16 soundscapes.|Reproduce los 16 ambientes.|M8 18V6l12-3v12M8 10l12-3M8 18q-6-5-6 2 6 4 6-2M20 15q-6-4-6 2 6 4 6-2
rain:4|r|Indoor Weather|Lluvia de interior|Four forecasts. One roof.|Cuatro pronósticos. Un techo.|Play all four rain tracks.|Reproduce los cuatro ambientes de lluvia.|M2 12a10 9 0 0 1 20 0zM12 3v15q-2 6-5 0
nature:4|r|Municipal Park|Parque municipal|The river has office hours.|El río tiene horario de oficina.|Play all four nature tracks.|Reproduce los cuatro ambientes de naturaleza.|M7 21V4L2 15h10L7 4M16 21V8l-4 9h9L16 8
zen:4|r|Bathrobe Orchestra|Orquesta en albornoz|The conductor is a bamboo stick.|Dirige una caña de bambú.|Play all four Zen tracks.|Reproduce los cuatro ambientes zen.|M3 19L19 3l2 2L5 21zM5 3v6M2 6h6M18 14v6m-3-3h6
still:4|r|Quiet, in Stereo|Silencio en estéreo|The left ear has seconded the motion.|El oído izquierdo apoya la moción.|Play all four Stillness tracks.|Reproduce los cuatro ambientes de quietud.|M3 17V11a9 9 0 0 1 18 0v6M3 12h4v8H3zm14 0h4v8h-4z
deep-space|u|No Signal|Sin señal|The void is buffering.|El vacío se está cargando.|Play Deep Space.|Reproduce Espacio profundo.|M3 18l7-7m0 0Q10 3 21 3q0 11-8 12zM5 11h3M13 18v3
brown-noise|C|The Brown Note|La nota marrón|A coincidence, says the composer.|El compositor insiste en que es casualidad.|Play Brown Noise.|Reproduce Ruido marrón.|M2 13h4l3-9 5 16 3-9h5
cozy-fire|u|Indoor Barbecue|Parrillada de salón|The marshmallow is imaginary.|Trae tus propias nubes imaginarias.|Play Cozy Fire.|Reproduce el ambiente de fuego.|M12 2Q23 11 19 18T5 18Q1 12 7 8L10 13z
quotes:1|c|Footnote|Nota al pie|A tiny opinion has arrived.|Ha llegado una opinión de bolsillo.|See a catalog quote.|Descubre una cita de la colección.|M4 3h16v18H4zM8 7h8m-8 4h6m-6 6h4
quotes:10|c|The Intellectual|Intelectual de baño|You now own a very thin book.|Ya tienes un libro muy fino.|Discover 10 distinct quotes.|Descubre 10 citas distintas.|M2 5q6-3 10 1 4-4 10-1v14q-6-3-10 1-4-4-10-1zM12 6v14
quotes:42|R|The Meaning of Life|El sentido de la vida|Unfortunately, the question has been flushed.|Por desgracia, la pregunta se fue por el desagüe.|Discover 42 distinct quotes.|Descubre 42 citas distintas.|M6 8a6 5 0 1 1 9 4l-3 2v2m0 4h.1
quotes:100|r|Paperback Royalty|Realeza de bolsillo|The bookmark has a pension.|El marcapáginas ya cotiza.|Discover 100 distinct quotes.|Descubre 100 citas distintas.|M6 3h12v18l-6-5-6 5zM10 8h4
quotes:250|e|Half a Library|Media biblioteca|The other half is out on loan.|La otra mitad está en préstamo.|Discover 250 distinct quotes.|Descubre 250 citas distintas.|M3 4v16h18V4M7 6v10m4-12v12m3-10 4 10
quotes:500|l|Unemployed Philosopher|Filósofo en paro|No more reading. Now what?|Se acabó la lectura. ¿Y ahora qué?|Discover all 500 quotes.|Descubre las 500 citas.|M3 10l9-7 9 7M7 10v10m5-10v10m5-10v10M3 21h18M11 7h2
share|u|Unexpected Philosophy|Filosofía a domicilio|A thought has left the building.|Una idea ha salido del edificio.|Hand a card to the system share sheet or request a PNG download.|Envía una tarjeta al menú de compartir o solicita el PNG.|M4 13L20 4l-6 17-3-7zM11 14l9-10
images:100|e|Museum of Questionable Art|Museo de arte dudoso|The curator is a potato.|La comisaria es una patata.|Discover 100 different images.|Descubre 100 imágenes distintas.|M3 6h18v15H3zM6 17l5-6 4 4 2-2 2 4M10 6l2-4 3 4
images:200|l|The Collector|Colección privada|We ran out of wall.|Nos quedamos sin pared.|Discover all 200 images.|Descubre las 200 imágenes.|M3 3h8v9H3zM14 3h7v5h-7zM3 15h8v6H3zM14 11h7v10h-7z
22174172|U|Napoleon Complex|Complejo de Napoleón|He came for the bidet.|Vino por el bidé.|Discover Napoleon.|Descubre a Napoleón.|M2 16q5-1 6-7 4-8 8 0 1 6 6 7zM6 19h12
91281949|R|The Roman Empire|El Imperio romano|Et tu, bidet?|¿Tú también, bidé?|Discover Julius Caesar.|Descubre a Julio César.|M11 21Q0 14 6 4M13 21Q24 14 18 4M4 11l5 2m11-2-5 2M6 6l4 2m8-2-4 2
124305892|E|Chair.|Silla.|Chair.|Silla.|Discover the white chair.|Descubre la silla blanca.|M6 12V3h12v9M4 12h16v3H4zM6 15v6m12-6v6
118220500|R|The Enlightened Potato|La patata iluminada|It has eyes but refuses to judge.|Tiene ojos pero no juzga.|Discover the potato.|Descubre la patata.|M4 10Q7 1 16 4T19 18Q1 27 4 10M9 10h1m4 5h1
1456754|U|Unnecessary Duck|Pato innecesario|No department admits ordering this.|Nadie recuerda haberlo pedido.|Discover the rubber ducks.|Descubre los patitos de goma.|M3 12l6 1Q3 3 13 3q5 0 5 5l4 2-6 2q6 8-5 8-8 0-8-8
24096072|R|The Council of Frogs|El consejo de las ranas|Motion carried. Pond adjourned.|Moción aprobada. Se levanta el estanque.|Discover the red-eyed tree frog.|Descubre la rana de ojos rojos.|M4 11Q1 2 10 7h4q9-5 6 4 6 9-8 9T4 11M7 10h1m8 0h1M8 15q4 3 8 0
146336274|R|No Vacancy|Completo|Even Saturn has a ring around the bowl.|Hasta Saturno tiene cerco.|Discover Saturn.|Descubre Saturno.|M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M3 18Q-2 14 19 6Q28 9 3 18
198315716|U|Formal Attire|Etiqueta rigurosa|Nobody told him it was casual.|Nadie le dijo que podía venir de sport.|Discover the Humboldt penguin.|Descubre el pingüino de Humboldt.|M4 18Q3 3 12 3t8 15Q12 23 4 18M9 9l3 3 3-3zM3 14l-1 4m19-4 1 4
125982381|E|Occupied Satellite|Satélite ocupado|Please knock before landing.|Llama antes de alunizar.|Discover Orion near the Moon.|Descubre Orión junto a la Luna.|M3 13l9-9 5 5-9 9zM8 8l5 5M14 16q5 0 5-5M14 21q9 0 9-9
hall|c|Participation Trophy|Premio por venir|You found the prizes. Have a prize.|Encontraste los premios. Toma uno.|Visit Hall of Shit.|Visita Hall of Shit.|M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v6m-5 0h10
insights|c|Census Bureau|Oficina del censo|The numbers asked for a moment alone.|Los números piden intimidad.|Open Insights.|Abre las estadísticas.|M4 20v-6h4v6m2 0V4h4v16m2 0V9h4v11M2 20h20
language|c|IT Department|Soporte técnico|Have you tried turning it into Spanish?|¿Has probado a ponerlo en inglés?|Change language.|Cambia el idioma.|M2 4h12v9H8l-4 4v-4H2zM17 9h5v9h-3v3l-5-3h-4
dark|c|Curtains|Baja la persiana|The pixels have gone to bed.|Los píxeles se han acostado.|Switch to dark mode.|Activa el modo oscuro.|M3 4h18v16H3zM3 8h18M3 12h18M16 12v5
export|u|The Panama Papers|Los papeles de Panamá|A leak you can control.|Una filtración bajo control.|Prepare a JSON backup.|Prepara una copia JSON.|M3 8h18v13H3zM12 15V2m-5 5 5-5 5 5
csv|u|Cell Division|División celular|A spreadsheet has entered the chat.|Entra en escena la hoja de cálculo.|Prepare a CSV export.|Prepara una exportación CSV.|M3 4h18v16H3zM3 9h18M3 15h18M9 4v16
settings|c|Behind the Curtain|Entre bastidores|So that’s where the switches live.|Aquí viven los interruptores.|Visit Settings.|Abre Ajustes.|M3 6h18M3 12h18M3 18h18M7 4v4m9 2v4m-5 2v4
fart|C|Jurassic Fart|Pedo jurásico|The fossil record is mostly gas.|El registro fósil es puro gas.|Enable the comic fart option.|Activa el efecto de pedo.|M3 8q6 1 8 5L15 3h6v5h-4v9H8zM10 17v4m5-4v4
bat|U|Night Management|Gerencia nocturna|We have a cape in your size.|Tenemos una capa de tu talla.|Turn on dark mode between 22:00 and 05:59.|Activa el modo oscuro entre las 22:00 y las 05:59.|M2 6q6 0 8 5V7l2 2 2-2v4q2-5 8-5l-3 10q-5-3-7 4-2-7-7-4z
credits|C|End Credits|Títulos de crédito|The caterpillar did its own stunts.|La oruga hizo sus propias acrobacias.|Expand the credits on a wisdom card.|Despliega los créditos de una tarjeta.|M4 3h16v18H4zM4 8h16M8 3v5m8-5v5M9 13h6m-6 4h6
copy|R|Clipboard Archaeology|Arqueología del portapapeles|A second copy of civilisation.|Una segunda copia de la civilización.|Copy prepared export text successfully.|Copia el texto de una exportación.|M5 5h14v16H5zM9 3h6v5H9zM8 14l3 3 5-6
cheese|U|The Cheese Incident|El asunto del queso|Nobody move. It’s maturing.|Que nadie se mueva. Está curando.|A saved note contains cheese or queso as a whole word.|Una nota contiene la palabra queso o cheese.|M3 11l12-8 6 8v9H3zM3 11h18M8 15h1m6 2h1
banano|L|Banano|Banano|The developer has been expecting you.|El creador te estaba esperando.|A saved note contains the whole word banano.|Una nota contiene la palabra banano.|M4 3Q9 18 21 9Q18 23 7 18Q2 14 4 3M4 4l4 1
tax|R|Audit Pending|Inspección pendiente|A small accountant lives in the margins.|Un contable diminuto vive en el margen.|A saved note contains tax or impuesto as a whole word.|Una nota contiene la palabra impuesto o tax.|M4 3h16v18l-4-3-4 3-4-3-4 3zM8 8h8m-8 5h5
spud|E|The Potato Understands|La patata te comprende|Some things cannot be explained.|Hay cosas que no tienen explicación.|See the potato and finish a guided meditation on the same local day.|Descubre la patata y termina una meditación guiada el mismo día local.|M4 13Q0 4 12 6Q23 3 20 15T4 13M12 2v4M8 13h1m6 0h1M9 17h6
orbit|E|Space Program|Programa espacial|Ground control has excused itself.|Control de tierra se ha ausentado.|Discover Saturn and play Deep Space, in either order.|Descubre Saturno y reproduce Espacio profundo, en cualquier orden.|M3 17l5-7Q13 2 21 3q1 8-7 13l-7 5 2-6zM14 9h1M3 21l2-2
puddle|E|Duck Forecast|Probabilidad de pato|Scattered ducks with a chance of bread.|Patos dispersos con riesgo de pan.|Discover the ducks and play all four rain tracks.|Descubre los patitos y reproduce los cuatro ambientes de lluvia.|M6 4l-2 4m9-5-2 4m9-3-2 4M3 14q4 4 9 0t9 0M3 19q4 4 9 0t9 0
`;
export const catalog = rows.trim().split('\n').map((line,i)=>{
  const [id,code,en,es,joke,broma,rule,regla,icon]=line.split('|');
  const [metric,count]=id.split(':');
  return {id,metric,target:Number(count)||1,rarity:'curel'.indexOf(code.toLowerCase()),
    secret:code===code.toUpperCase(),category:[12,20,33,46,55,65,72,83,90,94,97,100].findIndex(end=>i<end),
    name:[en,es],description:[joke,broma],condition:[rule,regla],icon};
});
