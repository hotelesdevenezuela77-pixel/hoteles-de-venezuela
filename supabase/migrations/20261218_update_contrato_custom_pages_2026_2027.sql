-- =============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE: Actualización de registro /contrato (Vigencia 2026–2027)
-- en public.custom_pages (id = 4, slug = 'contrato').
-- Respaldo íntegro del texto original guardado en:
--   docs/legal/backup_contrato_original_custom_pages_id4.md
-- No destructiva: actualiza únicamente el contenido y metadatos de slug = 'contrato'.
-- =============================================================================

UPDATE public.custom_pages
SET
  title = 'Contrato de Servicios SaaS y Posicionamiento Digital (2026–2027) | Hoteles de Venezuela',
  content = $hdv_contract_2026_2027$
<article>
  <h1>CONTRATO DE PRESTACIÓN DE SERVICIOS TECNOLÓGICOS, MEMBRESÍA SAAS Y POSICIONAMIENTO DIGITAL (VIGENCIA 2026–2027)</h1>
  <p><strong>ENTRE:</strong> <strong>Webmasterpro Entertainment Corporation, C.A.</strong>, inscrita bajo el RIF <strong>J-40505778-5</strong>, con operación tecnológica y soporte en la República Bolivariana de Venezuela, y <strong>Hoteles de Venezuela LLC</strong>, domiciliada en 408 W Poplar St, Olathe, KS 66061, Estados Unidos de América, titular del portal <strong>hotelesdevenezuela.com</strong> (en lo adelante conjuntamente <strong>“LAS ENTIDADES OPERADORAS”</strong> o <strong>“LA COMPAÑÍA”</strong>); y por la otra parte el establecimiento <strong>[NOMBRE DEL ESTABLECIMIENTO / RAZÓN SOCIAL]</strong>, RIF <strong>[NÚMERO DE RIF]</strong> (en lo adelante <strong>“EL ESTABLECIMIENTO ABONADO”</strong>), se conviene el presente contrato sujeto a las siguientes cláusulas:</p>

  <h2>PRIMERA: OBJETO DEL CONTRATO Y MODELO 0% COMISIONES</h2>
  <p>LA COMPAÑÍA proveerá a EL ESTABLECIMIENTO ABONADO acceso a la plataforma SaaS, directorio certificado y herramientas de visibilidad orgánica en Google de <strong>Hoteles de Venezuela</strong>, conforme al plan de membresía vigente seleccionado en <strong>https://hotelesdevenezuela.com/membresias</strong>. Todas las reservaciones y consultas gestionadas desde el ecosistema operan bajo un modelo estricto de <strong>0% comisiones por intermediación</strong> y <strong>trato directo por WhatsApp y canales oficiales</strong> del establecimiento, conservando EL ESTABLECIMIENTO ABONADO el 100% del monto de cada estadía.</p>

  <h2>SEGUNDA: PLANES SAAS VIGENTES, INFRAESTRUCTURA Y SOPORTE</h2>
  <p>Los servicios, módulos operativos (Panel de Propietarios, Inventario y Tarifas, Agenda, CRM Leads WhatsApp, Aplicación Web Propia, Club y Cupones e infraestructura asociada) y tarifas se rigen por el catálogo oficial vigente de membresías (modalidad Mensual o Anual) publicado en <strong>/membresias</strong>: <em>HDV Esencial</em>, <em>HDV Hoteles 3 y 4★ · $1 Diario</em>, <em>HDV Pro · Cupo Fundador</em> y <em>HDV Elite · Corporativo</em>, identificados con correlativo <code>HDV-FAC-AAAA-XXXX</code>. En caso de contratarse campañas externas de pauta pagada (como Meta Ads), el presupuesto de inversión publicitaria corre exclusivamente por cuenta de EL ESTABLECIMIENTO ABONADO.</p>

  <h2>TERCERA: VIGENCIA 2026–2027 Y EJECUCIÓN DE RECURSOS</h2>
  <p>El presente contrato rige para la vigencia oficial <strong>2026–2027</strong> (validez inmediata desde diciembre de 2026 y cobertura continua durante 2027), conforme al ciclo de facturación mensual o anual contratado. Dada la asignación inmediata de licencias, infraestructura en la nube, configuración técnica y horas de despliegue especializado, los montos efectivamente abonados por periodos activados o infraestructura reservada se consideran fondos de ejecución definitiva y no son reembolsables por cancelación anticipada.</p>

  <h2>CUARTA: PROPIEDAD INTELECTUAL DEL SOFTWARE Y TITULARIDAD DE DATOS</h2>
  <ul>
    <li><strong>Del Software y la Plataforma:</strong> El código fuente, diseño, arquitectura multi-tenant, módulos SaaS, marcas y el Sello de Verificación HDV son propiedad intelectual exclusiva de Webmasterpro Entertainment Corporation, C.A. y Hoteles de Venezuela LLC. Se otorga a EL ESTABLECIMIENTO ABONADO una licencia de uso no exclusiva y no transferible mientras su suscripción permanezca activa.</li>
    <li><strong>De los Datos y Reservas del Establecimiento:</strong> Toda la data comercial, cartera de huéspedes, leads captados, tarifas y registros de reservas generados por la operación del alojamiento son propiedad exclusiva de EL ESTABLECIMIENTO ABONADO.</li>
  </ul>

  <h2>QUINTA: GARANTÍA DE DISPONIBILIDAD (SLA) Y SOPORTE TÉCNICO</h2>
  <p>LA COMPAÑÍA garantiza una meta de disponibilidad operativa del <strong>99%</strong> en la infraestructura web y servicios cloud del ecosistema. En caso de presentarse una interrupción técnica continua imputable exclusivamente a LA COMPAÑÍA por más de cuarenta y ocho (48) horas consecutivas, se compensará a EL ESTABLECIMIENTO ABONADO con una extensión proporcional del periodo de vigencia sin costo adicional.</p>

  <h2>SEXTA: CORRESPONSABILIDAD, VERACIDAD Y GOBERNANZA DE VALORACIÓN</h2>
  <p>EL ESTABLECIMIENTO ABONADO responde de manera exclusiva por la veracidad, legalidad y actualización oportuna de sus tarifas, disponibilidad, fotografías, permisos y servicios declarados. Las solicitudes formales de actualización técnica asistida serán procesadas en un lapso objetivo de hasta cuarenta y ocho (48) horas hábiles. La puntuación pública exhibida bajo la etiqueta <strong>“Valoración de Google”</strong> es verificada y actualizada únicamente por Hoteles de Venezuela, sin posibilidad de autocalificación por parte del establecimiento.</p>

  <h2>SÉPTIMA: SEGURIDAD TÉCNICA, POLÍTICA ANTISPAM Y PROTECCIÓN DE CANALES</h2>
  <p>Queda estrictamente prohibido el envío de correo masivo no solicitado (Spam), el scraping automatizado o el uso ilícito de los canales de mensajería y dominios provistos. LA COMPAÑÍA aplicará protocolos de seguridad, auditoría forense y, en caso de riesgo fundado o morosidad prolongada, medidas preventivas de contención preservando la trazabilidad histórica del registro.</p>

  <h2>OCTAVA: RESGUARDO LOGÍSTICO Y AUDITORÍA TÉCNICA IN SITU (MUTUO ACUERDO)</h2>
  <p>Cuando ambas partes acuerden realizar auditorías técnicas presenciales, levantamiento fotográfico, inspección de verificación o configuraciones in situ en las instalaciones de EL ESTABLECIMIENTO ABONADO, las condiciones de apoyo logístico u hospedaje para el personal técnico asignado quedarán <strong>sujetas estrictamente a la disponibilidad del establecimiento, notificación previa y mutuo acuerdo escrito</strong> entre las partes.</p>

  <h2>NOVENA: ACEPTACIÓN, TRAZABILIDAD Y FIRMAS</h2>
  <p>La suscripción de este documento, la validación digital en el Pre-Registro Oficial (<code>/pre-registro</code>) o la activación formal del plan contratado constituyen la aceptación vinculante de las presentes condiciones, en armonía con los Términos y Condiciones publicados en <strong>https://hotelesdevenezuela.com/terminos</strong>.</p>
</article>
$hdv_contract_2026_2027$,
  is_published = true
WHERE slug = 'contrato' OR id = 4;
