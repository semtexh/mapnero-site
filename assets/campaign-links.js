/* Keep a known public campaign on the path to the app stores. No storage or telemetry. */
(function () {
  'use strict';
  const campaigns = Object.freeze({
    chatgpt_web: 'chatgpt.com',
    youtube_profile: 'youtube',
    instagram_profile: 'instagram',
    pinterest_profile: 'pinterest',
    x_profile: 'x',
    linkedin_profile: 'linkedin',
    linkedin_egirdir_tr: 'linkedin',
    linkedin_geopdf_20: 'linkedin',
    x_geopdf_20: 'x',
    saashub_profile: 'saashub',
    product_hunt_launch: 'product_hunt',
    facebook_profile: 'facebook',
    reddit_profile: 'reddit',
    yt_practice_20261105: 'youtube',
    practice_hook_a: 'youtube',
    practice_hook_b: 'youtube',
    practice_hook_c: 'youtube',
    pt_geopdf_x: 'x',
    danau_toba_x: 'x',
    danau_toba_qgis_id: 'mapnero_website',
    danau_toba_print_id: 'qr',
    cnm_geopdf_br: 'email',
    south_cape_geopdf: 'newsletter',
    jagat_mapala_geopdf: 'email',
    bogota_geotiff_x: 'x',
    desktop_qr: 'qr',
    github_readme: 'github',
    thenerolabs_home: 'thenerolabs_website',
    first_map_pdf: 'mapnero_website',
    create_pdf_guide: 'mapnero_website',
    geopdf_classroom: 'mapnero_website',
    'geopdf_classroom_zh_hant': 'mapnero_website',
    download_start_zh_hant: 'mapnero_website',
    geopdf_maps_zh_hant: 'mapnero_website',
    geotiff_maps_zh_hant: 'mapnero_website',
    qgis_fieldwork_zh_hant: 'mapnero_website',
    slope_angle_guide: 'mapnero_website',
    website_demo_practice: 'mapnero_website',
    website_home: 'mapnero_website',
    geopdf_maps: 'mapnero_website',
    geopdf_watch: 'mapnero_website',
    avenza_alternative: 'mapnero_website',
    avenza_alternative_tr: 'mapnero_website',
    avenza_alternative_de: 'mapnero_website',
    avenza_alternative_es: 'mapnero_website',
    avenza_alternative_id: 'mapnero_website',
    avenza_alternative_pt_br: 'mapnero_website',
    best_free_geopdf_apps: 'mapnero_website',
    best_free_geopdf_apps_pt_br: 'mapnero_website',
    best_free_geopdf_apps_es: 'mapnero_website',
    best_free_geopdf_apps_id: 'mapnero_website',
    best_free_geopdf_apps_tr: 'mapnero_website',
    best_free_geopdf_apps_fr: 'mapnero_website',
    qgis_mobile_fieldwork_fr: 'mapnero_website',
    forestry_guide: 'mapnero_website'
  });
  const routes = new Set([
    "/qgis-mobile-fieldwork-af.html",
    "/qgis-mobile-fieldwork-ar.html",
    "/qgis-mobile-fieldwork-da.html",
    "/qgis-mobile-fieldwork-de.html",
    "/qgis-mobile-fieldwork-el.html",
    "/qgis-mobile-fieldwork-fi.html",
    "/qgis-mobile-fieldwork-hi.html",
    "/qgis-mobile-fieldwork-it.html",
    "/qgis-mobile-fieldwork-ja.html",
    "/qgis-mobile-fieldwork-ko.html",
    "/qgis-mobile-fieldwork-ms.html",
    "/qgis-mobile-fieldwork-nb.html",
    "/qgis-mobile-fieldwork-pl.html",
    "/qgis-mobile-fieldwork-ru.html",
    "/qgis-mobile-fieldwork-sv.html",
    "/qgis-mobile-fieldwork-uk.html",
    "/qgis-mobile-fieldwork-ur.html",
    "/qgis-mobile-fieldwork-zh-hans.html",
    "/qgis-mobile-fieldwork-zh-hant.html",
    "/geotiff-maps-af.html",
    "/geotiff-maps-ar.html",
    "/geotiff-maps-da.html",
    "/geotiff-maps-de.html",
    "/geotiff-maps-el.html",
    "/geotiff-maps-fi.html",
    "/geotiff-maps-hi.html",
    "/geotiff-maps-it.html",
    "/geotiff-maps-ja.html",
    "/geotiff-maps-ko.html",
    "/geotiff-maps-ms.html",
    "/geotiff-maps-nb.html",
    "/geotiff-maps-pl.html",
    "/geotiff-maps-ru.html",
    "/geotiff-maps-sv.html",
    "/geotiff-maps-tr.html",
    "/geotiff-maps-uk.html",
    "/geotiff-maps-ur.html",
    "/geotiff-maps-zh-hans.html",
    "/geotiff-maps-zh-hant.html",
    "/geopdf-maps-af.html",
    "/geopdf-maps-el.html",
    "/geopdf-maps-hi.html",
    "/geopdf-maps-it.html",
    "/geopdf-maps-ja.html",
    "/geopdf-maps-ko.html",
    "/geopdf-maps-ms.html",
    "/geopdf-maps-pl.html",
    "/geopdf-maps-ru.html",
    "/geopdf-maps-uk.html",
    "/geopdf-maps-ur.html",
    "/geopdf-maps-zh-hans.html",
    "/geopdf-maps-zh-hant.html",
    "/slope-angle.html",
    "/slope-angle-tr.html",
    "/slope-angle-id.html",
    "/best-free-offline-geopdf-apps.html",
    "/ucretsiz-geopdf-uygulamalari.html",
    "/qgis-mobile-fieldwork-tr.html",
    "/measure-map-distance-es.html",
    "/apps-geopdf-gratis-pt-br.html",
    "/apps-geopdf-gratis-es.html",
    "/aplikasi-geopdf-gratis-id.html",
    "/applications-geopdf-gratuites.html",
    "/avenza-alternative.html",
    "/avenza-alternative-tr.html",
    "/avenza-alternative-de.html",
    "/avenza-alternative-es.html",
    "/avenza-alternative-id.html",
    "/avenza-alternative-pt-br.html",
    "/start-ar.html",
    "/start-de.html",
    "/start-fr.html",
    "/start-hi.html",
    "/start-it.html",
    "/start-ru.html",
    "/start-tr.html",
    "/start-uk.html",
    "/start-ur.html",
    "/geopdf-classroom.html",
    "/geopdf-classroom-zh-hant.html",
    "/start-ja.html",
    "/start-ko.html",
    "/start-pl.html",
    "/start-el.html",
    "/forestry-surveys-es.html",
    "/forestry-surveys-tr.html",
    "/watch-forestry-survey.html",
    "/create-pdf-map.html",
    "/create-pdf-map-tr.html",
    "/create-pdf-map-es.html",
    "/create-pdf-map-id.html",
    "/start-ms.html",
    "/start-af.html",
    "/start-zh-hans.html",
    "/start-zh-hant.html",
    "/start-nb.html",
    "/geopdf-maps-nb.html",
    "/start-sv.html",
    "/geopdf-maps-sv.html",
    "/start-da.html",
    "/geopdf-maps-da.html",
    "/start-fi.html",
    "/geopdf-maps-fi.html",
    "/geopdf-maps-de.html",
    "/geopdf-maps-tr.html",
    "/geopdf-maps-ar.html",
    "/start-es.html",
    "/press.html",
    "/demo.html",
    "/file-geodatabase.html",
    "/file-geodatabase-de.html",
    "/file-geodatabase-fr.html",
    "/file-geodatabase-tr.html",
    "/file-geodatabase-es.html",
    "/file-geodatabase-id.html",
    "/file-geodatabase-pt-br.html",
    "/forestry-surveys-pt-br.html", "/forestry-surveys-id.html", "/forestry-surveys.html", "/start-id.html", "/start-pt-br.html", "/start.html", "/watch-geopdf-fieldwork.html", "/", "/buffer-map.html", "/geofence-alerts-es.html", "/geofence-alerts-pt-br.html", "/geofence-alerts.html", "/geopdf-maps-es.html", "/geopdf-maps-fr.html", "/geopdf-maps-id.html", "/geopdf-maps-pt-br.html", "/geopdf-maps.html", "/geotiff-maps-es.html", "/geotiff-maps-fr.html", "/geotiff-maps-id.html", "/geotiff-maps-pt-br.html", "/geotiff-maps.html", "/guides.html", "/route-builder.html", "/route-builder-id.html", "/route-builder-es.html", "/route-builder-pt-br.html", "/save-field-point-id.html", "/index.html", "/measure-map-distance.html", "/offline-gps-tracks-es.html", "/offline-gps-tracks-id.html", "/offline-gps-tracks-pt-br.html", "/offline-gps-tracks.html", "/qgis-mobile-fieldwork-es.html", "/qgis-mobile-fieldwork-fr.html", "/qgis-mobile-fieldwork-id.html", "/qgis-mobile-fieldwork-pt-br.html", "/qgis-mobile-fieldwork.html", "/save-field-point-es.html", "/save-field-point-pt-br.html", "/save-field-point.html"]);
  function rewriteHref(href, pageUrl) {
    let page, target;
    try { page = new URL(pageUrl); target = new URL(href, page); }
    catch (_) { return href; }
    const explicitCampaign = page.searchParams.get('mn_campaign');
    const campaign = explicitCampaign === null && page.searchParams.get('utm_source') === 'chatgpt.com'
      ? 'chatgpt_web'
      : explicitCampaign;
    if (!Object.prototype.hasOwnProperty.call(campaigns, campaign) ||
        page.origin !== 'https://www.mapnero.com' ||
        !routes.has(page.pathname) || !['https:', 'http:'].includes(target.protocol)) return href;
    if (target.origin === 'https://apps.apple.com' &&
        /^\/app\/(?:apple-store\/)?id6758651027$/.test(target.pathname)) {
      target.searchParams.set('ct', campaign);
      return target.href;
    }
    if (target.origin === 'https://play.google.com' &&
        target.pathname === '/store/apps/details' &&
        target.searchParams.get('id') === 'com.thenerolabs.mapnero') {
      target.searchParams.set('utm_source', campaigns[campaign]);
      target.searchParams.set('utm_campaign', campaign);
      return target.href;
    }
    if (href.startsWith('#')) return href;
    if (target.origin === page.origin && routes.has(target.pathname)) {
      target.searchParams.set('mn_campaign', campaign);
      return target.href;
    }
    return href;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { rewriteHref, campaigns };
  if (typeof document === 'undefined') return;
  function update(link) {
    if (!link || link.hasAttribute('download')) return;
    const old = link.getAttribute('href');
    if (!old) return;
    const next = rewriteHref(old, window.location.href);
    if (next !== old) link.setAttribute('href', next);
  }
  document.querySelectorAll('a[href]').forEach(update);
  // Also handle guide links created after the initial page render.
  ['click', 'auxclick', 'contextmenu'].forEach(function (eventName) {
    document.addEventListener(eventName, function (event) {
      if (event.target && event.target.closest) update(event.target.closest('a[href]'));
    }, true);
  });
}());
