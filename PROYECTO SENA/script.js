/*************************************************
 * CONFIGURACIÓN
 *************************************************/
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzi5qhaevSThf0BMYsTZWmi0XXyB4EKeI9a-H9TqSsvfxObKNjIe8XN3JBuPMyV5W2nRw/exec";
const DIAS_VIGENCIA_EPS = 30;
const MAYORIA_EDAD = 18; // Definición de la mayoría de edad

/*************************************************
 * DATOS (Simulación de Base de Datos)
 *************************************************/
const aprendicesPorFicha = {
    "3408322": [
        { documento: "1032397240", nombre: "Jhon Jairo Martinez" },
        { documento: "1002345678", nombre: "Ana López Torres" }
    ],
    "321": [
        { documento: "1074810015", nombre: "Pedro Ruiz Soto" }
    ]
};

/*************************************************
 * REGLAS DE DOCUMENTOS 
 * (Se usa 'TI' para menores y 'CC' para mayores/adultos)
 *************************************************/
const reglas = {
    // REGLAS MENORES DE EDAD (basadas en TI)
    "TI_TECNICO": [
        "Formato de compromiso SENA",
        "Documento de identidad",
        "EPS / ADRES",
        "Formato tratamiento de datos menor de edad",
        "Documento de identidad del Acudiente"
    ],
    "TI_TECNOLOGO": [
        "Formato de compromiso SENA",
        "Documento de identidad",
        "EPS / ADRES",
        "Diploma de Bachiller",
        "ICFES",
        "Formato tratamiento de datos menor de edad",
        "Documento de identidad del Acudiente"
    ],
    
    // REGLAS MAYORES DE EDAD (basadas en CC)
    "CC_TECNICO": [
        "Formato de compromiso SENA",
        "Documento de identidad",
        "EPS / ADRES"
    ],
    "CC_TECNOLOGO": [
        "Formato de compromiso SENA",
        "Documento de identidad",
        "EPS / ADRES",
        "Diploma de Bachiller",
        "ICFES"
    ]
};

/*************************************************
 * ELEMENTOS DOM
 *************************************************/
const form = document.getElementById("formulario");
const contDocs = document.getElementById("documentos-dinamicos");
const mensaje = document.getElementById("mensaje");

const fichaSelect = document.getElementById("ficha");
const documentoSelect = document.getElementById("documento");
const nombreInput = document.getElementById("nombre");
const tipoDocumentoSelect = document.getElementById("tipoDocumento");
const programaSelect = document.getElementById("programa");
const documentosPreview = document.getElementById("documentos-preview");

// Elementos de la nueva lógica de edad
const fechaNacimientoContainer = document.getElementById("fechaNacimientoContainer");
const fechaNacimientoInput = document.getElementById("fechaNacimiento");

const btnPrev = document.getElementById("btnPrev");
const btnNext = document.getElementById("btnNext");
const btnSubmit = document.getElementById("btnSubmit");
const progressBar = document.getElementById("progressBar");
const stepTitle = document.getElementById("step-title");

/*************************************************
 * CONTROL DE PASOS
 *************************************************/
let stepsArray = ["step-initial", "step-rules", "step-final"];
let currentStep = 0;

function showStep(i) {
    if (i < 0 || i >= stepsArray.length) return;

    document.querySelectorAll(".step").forEach(s => s.style.display = "none");
    document.getElementById(stepsArray[i]).style.display = "block";

    currentStep = i;
    
    const totalSteps = stepsArray.length - 1;
    const progressValue = totalSteps > 0 ? (i / totalSteps) * 100 : 100;

    progressBar.style.width = `${progressValue}%`;

    btnPrev.style.display = i > 0 ? "block" : "none";
    btnNext.style.display = i < stepsArray.length - 1 ? "block" : "none";
    btnSubmit.style.display = i === stepsArray.length - 1 ? "block" : "none";

    stepTitle.textContent = `Paso ${i + 1} de ${stepsArray.length}`;
    mensaje.innerHTML = "";
}

showStep(0);

/*************************************************
 * CARGA DE APRENDICES (PASO 1)
 *************************************************/
fichaSelect.onchange = () => {
    documentoSelect.innerHTML = '<option value="">Seleccione</option>';
    nombreInput.value = "";

    aprendicesPorFicha[fichaSelect.value]?.forEach(a => {
        documentoSelect.innerHTML += `<option value="${a.documento}">${a.documento}</option>`;
    });
    documentoSelect.value = "";
    nombreInput.value = "";
};

documentoSelect.onchange = () => {
    const a = aprendicesPorFicha[fichaSelect.value]
        ?.find(x => x.documento === documentoSelect.value);
    nombreInput.value = a?.nombre || "";
};

/*************************************************
 * LÓGICA CONDICIONAL DE EDAD / PREVISUALIZACIÓN (PASO 2)
 *************************************************/

// Función auxiliar para calcular la edad
function getAge(dateString) {
    const today = new Date();
    const birthDate = new Date(dateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}

// Determina el tipo de regla (TI o CC) basado en el tipo de ID y la edad (si aplica)
function determineRuleType(tipoDoc, fechaNac) {
    if (tipoDoc === "TI") return "TI";
    if (tipoDoc === "CC") return "CC";
    
    if (tipoDoc === "PPT" || tipoDoc === "CE") {
        if (!fechaNac) return null;
        
        const edad = getAge(fechaNac);
        return edad >= MAYORIA_EDAD ? "CC" : "TI";
    }

    return null;
}


function updatePreview() {
    const tipo = tipoDocumentoSelect.value;
    const prog = programaSelect.value;
    const fechaNac = fechaNacimientoInput.value;

    // 1. Mostrar/Ocultar campo de Fecha de Nacimiento
    if (tipo === "PPT" || tipo === "CE") {
        fechaNacimientoContainer.style.display = 'block';
        fechaNacimientoInput.required = true;
    } else {
        fechaNacimientoContainer.style.display = 'none';
        fechaNacimientoInput.required = false;
        fechaNacimientoInput.value = ''; 
    }

    if (tipo && prog) {
        const ruleType = determineRuleType(tipo, fechaNac);
        
        if (!ruleType) {
            documentosPreview.style.display = 'none';
            return;
        }

        const clave = `${ruleType}_${prog}`;
        const docs = reglas[clave];

        let html = '<p class="fw-bold mb-2"><i class="bi bi-file-earmark-ruled-fill me-1"></i> Documentos a cargar:</p><ul class="list-group">';
        
        if (docs) {
            docs.forEach(doc => {
                html += `<li class="list-group-item small"><i class="bi bi-file-earmark-check-fill me-1 text-success"></i> ${doc}</li>`;
            });
        } else {
             html += `<li class="list-group-item small text-danger">⚠️ No hay reglas definidas para la combinación ${clave}.</li>`;
        }
        html += '</ul>';
        
        documentosPreview.innerHTML = html;
        documentosPreview.style.display = 'block';
    } else {
        documentosPreview.style.display = 'none';
    }
};

[tipoDocumentoSelect, programaSelect, fechaNacimientoInput].forEach(input => {
    input.onchange = updatePreview;
});


/*************************************************
 * GENERAR DOCUMENTOS DINÁMICOS (PASO 3 en adelante)
 *************************************************/

function createDocFieldHTML(docName, index) {
    const esEPS = docName.includes("EPS") || docName.includes("ADRES");
    const id = `step-doc-${index}`;

    let hint = "Solo se acepta formato **PDF**. Verifique la legibilidad.";
    if (docName.includes("Acudiente")) {
        hint = "Documento de identidad del padre, madre o acudiente. Solo se acepta formato **PDF**.";
    } else if (docName.includes("ICFES") || docName.includes("Bachiller")) {
        hint = "Certificado o Diploma. Solo se acepta formato **PDF**.";
    } else if (docName.includes("Formato de compromiso")) {
        hint = "Formato de matrícula/compromiso. Solo se acepta formato **PDF**.";
    } else if (docName.includes("menor de edad")) {
        hint = "Formato de tratamiento de datos personales para menores. Solo se acepta formato **PDF**.";
    }

    return `
        <div id="${id}" class="step doc-card" style="display:none;">
            <h4 class="load-instruction-heading">${index + 1}. ${docName}</h4>
            
            <div class="instruction-note">
                <i class="bi bi-info-circle-fill me-1"></i> ${hint}
            </div>

            <input type="file"
                class="form-control archivo mt-3"
                data-doc="${docName}"
                data-index="${index}"
                accept="application/pdf"
                required>
            
            <span class="file-preview small text-success mt-1 d-block" style="display: none;">
                <i class="bi bi-file-pdf-fill me-1"></i> Archivo seleccionado: 
            </span>

            ${esEPS ? `
                <label class="mt-3 label-required">Fecha de impresión del certificado EPS/ADRES</label>
                <input type="date" class="form-control fecha-eps" required>
                <p class="file-hint text-warning"><i class="bi bi-exclamation-triangle-fill"></i> Debe ser menor a ${DIAS_VIGENCIA_EPS} días.</p>
            ` : ''}

            <div class="form-check mt-3">
                <input class="form-check-input" type="checkbox" required>
                <label class="form-check-label small">
                    <span class="text-danger">*</span> Confirmo que el documento es legible y corresponde a lo solicitado.
                </label>
            </div>
        </div>
    `;
}


function generarDocumentos() {
    contDocs.innerHTML = "";
    
    const ruleType = determineRuleType(tipoDocumentoSelect.value, fechaNacimientoInput.value);
    const prog = programaSelect.value;
    
    const clave = `${ruleType}_${prog}`;

    const docs = reglas[clave] || [];
    const nuevosSteps = [];

    docs.forEach((doc, i) => {
        const id = `step-doc-${i}`;
        nuevosSteps.push(id);
        const html = createDocFieldHTML(doc, i);
        contDocs.insertAdjacentHTML('beforeend', html);
    });

    stepsArray = ["step-initial", "step-rules", ...nuevosSteps, "step-final"];
    setupFilePreviewListeners(); // ¡IMPORTANTE! Inicializar los listeners para los nuevos campos
}

// NUEVA FUNCIÓN: Configura los listeners para la previsualización de archivos
function setupFilePreviewListeners() {
    document.querySelectorAll(".archivo").forEach(input => {
        input.addEventListener('change', (e) => {
            const previewSpan = e.target.closest('.doc-card').querySelector('.file-preview');
            
            if (e.target.files.length > 0) {
                previewSpan.innerHTML = `<i class="bi bi-file-pdf-fill me-1"></i> Archivo seleccionado: <strong>${e.target.files[0].name}</strong>`;
                previewSpan.style.display = 'block';
            } else {
                previewSpan.style.display = 'none';
            }
        });
    });
}


/*************************************************
 * VALIDACIONES
 *************************************************/

function validarEPS() {
    const step = document.getElementById(stepsArray[currentStep]);
    const fechaInput = step.querySelector(".fecha-eps");
    if (!fechaInput) return true;

    const hoy = new Date();
    const fechaImpresion = new Date(fechaInput.value);
    
    const diffTime = hoy.getTime() - fechaImpresion.getTime();
    const diffDays = diffTime / (1000 * 3600 * 24);

    if (diffDays > DIAS_VIGENCIA_EPS || diffDays < 0) {
        mensaje.innerHTML = `<div class='alert alert-danger'>❌ El certificado EPS/ADRES debe ser reciente (máximo ${DIAS_VIGENCIA_EPS} días de impresión).</div>`;
        fechaInput.reportValidity();
        return false;
    }
    return true;
}

function validateCurrentStep() {
    mensaje.innerHTML = "";

    const currentStepElement = document.getElementById(stepsArray[currentStep]);
    const requiredInputs = currentStepElement.querySelectorAll('[required]');
    let isValid = true;
    
    for (let input of requiredInputs) {
        if (input.tagName === 'SELECT' && input.value === "") {
             isValid = false;
        } else if (!input.checkValidity()) {
            isValid = false;
        }

        if (!isValid) {
            input.reportValidity();
            mensaje.innerHTML = "<div class='alert alert-danger'>❌ Por favor, complete todos los campos obligatorios del paso actual.</div>";
            return false;
        }
    }
    
    if (stepsArray[currentStep] === "step-rules") {
        const tipoDoc = tipoDocumentoSelect.value;
        const fechaNac = fechaNacimientoInput.value;
        
        if ((tipoDoc === "PPT" || tipoDoc === "CE") && !fechaNac) {
             mensaje.innerHTML = "<div class='alert alert-danger'>❌ Debe ingresar la Fecha de Nacimiento para validar las reglas.</div>";
             return false;
        }

        const ruleType = determineRuleType(tipoDoc, fechaNac);
        const clave = `${ruleType}_${programaSelect.value}`;

        if (!reglas[clave]) {
            mensaje.innerHTML = "<div class='alert alert-danger'>❌ Combinación de Tipo de Documento y Programa no soportada (Regla no definida).</div>";
            return false;
        }
    }

    if (stepsArray[currentStep].startsWith("step-doc-") && !validarEPS()) {
        return false;
    }

    return true;
}


/*************************************************
 * NAVEGACIÓN
 *************************************************/
btnNext.onclick = () => {
    if (!validateCurrentStep()) {
        return;
    }

    if (stepsArray[currentStep] === "step-rules") {
        generarDocumentos();
    }
    
    if (stepsArray[currentStep].startsWith("step-doc-")) {
        const docCard = document.getElementById(stepsArray[currentStep]);
        docCard.classList.add('uploaded'); 
    }

    showStep(currentStep + 1);
};

btnPrev.onclick = () => {
    if (stepsArray[currentStep].startsWith("step-doc-")) {
        const docCard = document.getElementById(stepsArray[currentStep]);
        docCard.classList.remove('uploaded');
    }
    showStep(currentStep - 1);
}

/*************************************************
 * ENVÍO A DRIVE + RENOMBRADO (SUBMIT)
 *************************************************/
form.onsubmit = async e => {
    e.preventDefault();

    if (!validateCurrentStep()) return;

    btnSubmit.disabled = true;
    btnPrev.disabled = true;
    btnSubmit.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Enviando...';
    mensaje.innerHTML = "<div class='alert alert-warning'>⏳ Enviando documentos a la nube. **Por favor espere, esto puede tardar unos segundos**...</div>";

    try {
        const archivos = [];
        const cedula = documentoSelect.value;
        const tipoId = tipoDocumentoSelect.value;
        const ficha = fichaSelect.value;

        for (const input of document.querySelectorAll("#documentos-dinamicos .archivo")) {
            const f = input.files[0];
            const idx = String(Number(input.dataset.index) + 1).padStart(3, "0"); 
            const nombreDoc = input.dataset.doc;

            const nuevoNombre = `${idx} ${nombreDoc} ${tipoId} ${cedula}.pdf`;
            const base64 = await toBase64(f);

            archivos.push({
                nombre: nuevoNombre,
                tipo: f.type,
                contenido: base64
            });
        }

        const payload = {
            ficha: ficha,
            numero: cedula,
            nombre: nombreInput.value,
            tipo_id: tipoId,
            archivos
        };

        const r = await fetch(SCRIPT_URL, {
            method: "POST",
            mode: "no-cors",
            body: JSON.stringify(payload)
        });

        mensaje.innerHTML = "<div class='alert alert-success'>✔ **¡Documentos enviados con éxito!** La plataforma ha recibido y guardado sus archivos.</div>";

    } catch (error) {
        console.error("Error durante el envío:", error);
        mensaje.innerHTML = "<div class='alert alert-danger'>❌ **Error crítico de conexión o proceso**. Revise la consola del navegador.</div>";
    } finally {
        btnSubmit.disabled = false;
        btnPrev.disabled = false;
        btnSubmit.innerHTML = '<i class="bi bi-send-fill"></i> Enviar Documentos';
    }
};

/*************************************************
 * UTILIDAD BASE64
 *************************************************/
function toBase64(file) {
    return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => {
            const base64Content = fr.result.split(",")[1]; 
            resolve(base64Content);
        };
        fr.onerror = reject;
        fr.readAsDataURL(file);
    });
}