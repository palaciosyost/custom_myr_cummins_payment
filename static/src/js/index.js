/** @odoo-module **/

document.body.style.setProperty("height", "auto", "important");

const DBG = true;
function log(...args) { if (DBG) console.log("[ADDR]", ...args); }
function warn(...args) { if (DBG) console.warn("[ADDR]", ...args); }
function err(...args) { if (DBG) console.error("[ADDR]", ...args); }

function $(id) {
  const el = document.getElementById(id);
  log(`getElement('${id}') =>`, el ? "OK" : "NO");
  return el;
}

function hide(el) { if (el) el.style.display = "none"; }
function show(el, display = "block") { if (el) el.style.display = display; }

function setReadonly(el, flag) {
  if (!el) return;
  if (flag) el.setAttribute("readonly", "readonly");
  else el.removeAttribute("readonly");
}

/** API */
let apiReqSeq = 0;
async function apiConsultaDocumento(numero, tag) {
  const mySeq = ++apiReqSeq;
  const url = `/api/consulta_documento/${encodeURIComponent(numero)}`;
  log(`[${tag}] API#${mySeq} -> GET`, url);

  try {
    const r = await fetch(url);
    log(`[${tag}] API#${mySeq} status=`, r.status);

    const data = await r.json();
    log(`[${tag}] API#${mySeq} data=`, data);

    return { data, seq: mySeq };
  } catch (e) {
    err(`[${tag}] API#${mySeq} ERROR`, e);
    return { data: null, seq: mySeq, error: e };
  }
}

/** ZIP desde distrito: requiere data-zip/data-code en <option> */
function initZipFromDistrict() {
  log("initZipFromDistrict()");

  const district = $("l10n_pe_district");
  const zip = $("o_zip");
  if (!district || !zip) {
    warn("ZIP watcher: faltan elementos", { district: !!district, zip: !!zip });
    return;
  }

  district.addEventListener("change", () => {
    const opt = district.options[district.selectedIndex];
    log("District change:", {
      selectedIndex: district.selectedIndex,
      optValue: opt && opt.value,
      optText: opt && opt.text,
    });

    if (!opt) { zip.value = ""; return; }

    const v = opt.getAttribute("data-zip") || opt.getAttribute("data-code") || "";
    log("ZIP encontrado en option:", v);

    zip.value = v;
    log("ZIP input set =>", zip.value);
  });

  log("ZIP watcher OK");
}

/** Control Empresa */
function initEmpresaDocWatcher() {
  log("initEmpresaDocWatcher()");

  const type = $("identification_type_select");
  const vat = $("o_vat");
  const companyDiv = $("company_name_div");
  const companyName = $("o_company_name");
  const name = $("o_name");
  const street = $("o_street");

  if (!type || !vat) {
    warn("Empresa watcher: faltan elementos", { type: !!type, vat: !!vat });
    return;
  }

  const syncEmpresaUI = () => {
    const t = type.value;
    log("syncEmpresaUI tipo=", t);

    if (t === "4") {
      show(companyDiv);
      setReadonly(companyName, false);
      setReadonly(name, false);
      log("Empresa => RUC: show companyDiv");
    } else if (t === "5") {
      hide(companyDiv);
      if (companyName) companyName.value = "";
      setReadonly(companyName, true);
      log("Empresa => DNI: hide companyDiv, clear companyName");
    } else {
      hide(companyDiv);
      if (companyName) companyName.value = "";
      setReadonly(companyName, true);
      log("Empresa => Otro: hide companyDiv, clear companyName");
    }
  };

  syncEmpresaUI();

  type.addEventListener("change", () => {
    log("Empresa type change:", type.value);
    vat.value = "";
    syncEmpresaUI();
  });

  vat.addEventListener("keyup", async () => {
    const numero = (vat.value || "").trim();
    const t = type.value;
    log("Empresa vat keyup:", { tipo: t, numero, len: numero.length });

    if (t === "4" && numero.length === 11) {
      const { data } = await apiConsultaDocumento(numero, "EMPRESA");
      if (!data || data.error) {
        warn("EMPRESA: respuesta inválida o error", data);
        return;
      }

      if (data.razonSocial) {
        if (companyName) companyName.value = data.razonSocial || "";
        if (street && data.direccion) street.value = data.direccion || "";
        show(companyDiv);

        log("EMPRESA: llenado OK", {
          razonSocial: data.razonSocial,
          direccion: data.direccion,
        });
      } else {
        warn("EMPRESA: no vino razonSocial", data);
      }
    }
  });

  log("Empresa watcher OK");
}

/** Control Contacto */
function initContactoDocWatcher() {
  log("initContactoDocWatcher()");

  const type = $("contact_identification_type_select");
  const vat = $("o_vat_contact");
  const name = $("o_name");
  const street = $("o_street");

  if (!type || !vat || !name) {
    warn("Contacto watcher: faltan elementos", { type: !!type, vat: !!vat, name: !!name });
    return;
  }

  type.addEventListener("change", () => {
    log("Contacto type change:", type.value);
    vat.value = "";
    name.value = "";
    setReadonly(name, type.value === "5");
  });

  vat.addEventListener("keyup", async () => {
    const numero = (vat.value || "").trim();
    const t = type.value;
    log("Contacto vat keyup:", { tipo: t, numero, len: numero.length });

    if (t === "5" && numero.length === 8) {
      const { data } = await apiConsultaDocumento(numero, "CONTACTO-DNI");
      if (!data || data.error) {
        warn("CONTACTO-DNI: respuesta inválida o error", data);
        return;
      }

      if (data.nombreCompleto) {
        name.value = data.nombreCompleto || "";
        setReadonly(name, false);
        log("CONTACTO-DNI: llenado OK", { nombreCompleto: data.nombreCompleto });
      } else {
        warn("CONTACTO-DNI: no vino nombreCompleto", data);
      }
    }

    if (t === "4" && numero.length === 11) {
      const { data } = await apiConsultaDocumento(numero, "CONTACTO-RUC");
      if (!data || data.error) {
        warn("CONTACTO-RUC: respuesta inválida o error", data);
        return;
      }

      if (data.razonSocial) {
        name.value = data.razonSocial || "";
        setReadonly(name, false);
        if (street && data.direccion) street.value = data.direccion || "";
        log("CONTACTO-RUC: llenado OK", { razonSocial: data.razonSocial, direccion: data.direccion });
      } else {
        warn("CONTACTO-RUC: no vino razonSocial", data);
      }
    }
  });

  log("Contacto watcher OK");
}

function initAddressCustomizations() {
  log("DOMContentLoaded => initAddressCustomizations()");
  log("pathname:", window.location.pathname);

  if (!window.location.pathname.includes("/shop/address")) {
    warn("No es /shop/address, se sale");
    return;
  }

  initEmpresaDocWatcher();
  initContactoDocWatcher();
  initZipFromDistrict();

  log("initAddressCustomizations() DONE");
}

document.addEventListener("DOMContentLoaded", initAddressCustomizations);