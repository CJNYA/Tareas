/* =========================================================
   DEPÓSITOS Y MOVIMIENTOS - GESTIÓN DE BODEGA
   Versión manual
   ========================================================= */

(() => {

    "use strict";


    /* =====================================================
       CONFIGURACIÓN
    ===================================================== */

    const STORAGE_DEPOSITOS = "bodega_depositos_v1";
    const STORAGE_MOVIMIENTOS = "bodega_movimientos_v1";


    /* =====================================================
       VARIABLES
    ===================================================== */

    let depositos = [];
    let movimientos = {};


    /* =====================================================
       FUNCIONES AUXILIARES
    ===================================================== */

    const $ = (id) => document.getElementById(id);


    function generarId() {

        return Date.now().toString(36) +
            Math.random().toString(36).slice(2, 8);

    }


    function escapar(valor) {

        return String(valor ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    }


    function numero(valor) {

        let n = Number(
            String(valor ?? "")
                .replace(",", ".")
        );

        return Number.isFinite(n) ? n : 0;

    }


    function formatoNumero(valor, decimales = 0) {

        return Number(valor || 0).toLocaleString(
            "es-ES",
            {
                minimumFractionDigits: decimales,
                maximumFractionDigits: decimales
            }
        );

    }


    /* =====================================================
       GUARDADO AUTOMÁTICO
    ===================================================== */

    function guardar() {

        localStorage.setItem(
            STORAGE_DEPOSITOS,
            JSON.stringify(depositos)
        );

        localStorage.setItem(
            STORAGE_MOVIMIENTOS,
            JSON.stringify(movimientos)
        );

        $("guardado").textContent = "Guardado";
    }


    /* =====================================================
       CARGAR DATOS
    ===================================================== */

    function cargar() {

    try {

        depositos =
            JSON.parse(
                localStorage.getItem(STORAGE_DEPOSITOS)
            ) || [];


        movimientos =
            JSON.parse(
                localStorage.getItem(STORAGE_MOVIMIENTOS)
            ) || {};


        /* ---------------------------------------------
           PREPARAR ANÁLISIS 1 Y ANÁLISIS 2
        --------------------------------------------- */

        depositos.forEach((deposito) => {

            // Si tiene el análisis antiguo,
            // lo conservamos como Análisis 1.
            if (
                deposito.analisis &&
                !deposito.analisis1
            ) {

                deposito.analisis1 = {
                    ...deposito.analisis,
                    fecha: ""
                };

            }

            // Crear Análisis 2 vacío
            if (!deposito.analisis2) {

                deposito.analisis2 = {
                    fecha: "",
                    glucosa: "",
                    reductores: "",
                    alcohol: "",
                    ph: "",
                    acidez: "",
                    acetico: "",
                    malico: "",
                    sulfurosoLibre: ""
                };

            }

        });

    } catch (error) {

        console.error(
            "Error cargando los datos:",
            error
        );

        depositos = [];

        movimientos = {};
    }

}


    /* =====================================================
       NAVEGACIÓN
    ===================================================== */

    function configurarNavegacion() {

        document
            .querySelectorAll(".nav-btn")
            .forEach((boton) => {

                boton.addEventListener(
                    "click",
                    () => {

                        document
                            .querySelectorAll(".nav-btn")
                            .forEach((b) => {

                                b.classList.remove("active");

                            });


                        boton.classList.add("active");


                        document
                            .querySelectorAll(".page")
                            .forEach((pagina) => {

                                pagina.classList.remove("active");

                            });


                        const pagina =
                            $(boton.dataset.page);

                        if (pagina) {

                            pagina.classList.add("active");

                        }


                        if (
    boton.dataset.page === "movimientos"
) {

    renderizarMovimientos();

}

if (
    boton.dataset.page === "mezclas"
) {

    actualizarTotalLitrosMezcla();

}

                    }
                );

            });

    }


    /* =====================================================
       DEPÓSITOS
    ===================================================== */

    function renderizarDepositos() {

        const tbody = $("depBody");

        const vacio = $("depEmpty");


        if (!depositos.length) {

            tbody.innerHTML = "";

            vacio.style.display = "block";

            return;

        }


        vacio.style.display = "none";


        tbody.innerHTML =
            depositos.map((deposito) => {

                const tipo =
                    deposito.tipo === "fermentador"
                        ? "Fermentador"
                        : "Almacenamiento";


                const estado =
                    deposito.activo

                        ? `<span style="
                            color:#2e7d32;
                            font-weight:bold;">
                            Activo
                           </span>`

                        : `<span style="
                            color:#777;
                            font-weight:bold;">
                            Desactivado
                           </span>`;


                return `

                    <tr>

                        <td>
                            <b>
                                ${escapar(deposito.nombre)}
                            </b>
                        </td>


                        <td>
                            ${tipo}
                        </td>


                        <td>
                            ${formatoNumero(deposito.cap)} L
                        </td>


                        <td>
                            ${estado}
                        </td>


                        <td>

                            <div class="actions">

                                <button
                                    class="small-btn"
                                    data-accion="editar"
                                    data-id="${deposito.id}">

                                    ✏️ Editar

                                </button>


                                <button
                                    class="small-btn"
                                    data-accion="activar"
                                    data-id="${deposito.id}">

                                    ${
                                        deposito.activo
                                            ? "🔴 Desactivar"
                                            : "🟢 Activar"
                                    }

                                </button>


                                <button
                                    class="small-btn"
                                    data-accion="eliminar"
                                    data-id="${deposito.id}">

                                    🗑️ Eliminar

                                </button>

                            </div>

                        </td>

                    </tr>

                `;

            }).join("");

    }


    /* =====================================================
       MODAL
    ===================================================== */

    function abrirModal(deposito = null) {

        $("did").value =
            deposito?.id || "";


        $("nombre").value =
            deposito?.nombre || "";


        $("capacidad").value =
            deposito?.cap ?? "";


        $("tipo").value =
            deposito?.tipo || "fermentador";


        $("activo").checked =
            deposito
                ? Boolean(deposito.activo)
                : true;


        $("mtitle").textContent =
            deposito
                ? "Editar depósito"
                : "Añadir depósito";


        $("modal").classList.remove("hidden");


        setTimeout(() => {

            $("nombre").focus();

        }, 50);

    }


    function cerrarModal() {

        $("modal").classList.add("hidden");

    }


    /* =====================================================
       GUARDAR DEPÓSITO
    ===================================================== */

    function guardarDeposito(evento) {

        evento.preventDefault();


        const idDeposito =
            $("did").value;


        const nombre =
            $("nombre").value.trim();


        const capacidad =
            numero($("capacidad").value);


        const tipo =
            $("tipo").value;


        const activo =
            $("activo").checked;


        if (!nombre) {

            alert(
                "Escribe el número o nombre del depósito."
            );

            return;

        }


        if (capacidad < 0) {

            alert(
                "La capacidad no puede ser negativa."
            );

            return;

        }


        const existe =
            depositos.some((deposito) => {

                return deposito.id !== idDeposito &&
                    deposito.nombre
                        .toLowerCase()
                        === nombre.toLowerCase();

            });


        if (existe) {

            alert(
                "Ya existe un depósito con ese nombre."
            );

            return;

        }


        /* ---------------------------------------------
           EDITAR
        --------------------------------------------- */

        if (idDeposito) {

            const deposito =
                depositos.find(
                    (d) => d.id === idDeposito
                );


            if (deposito) {

                deposito.nombre = nombre;

                deposito.cap = capacidad;

                deposito.tipo = tipo;

                deposito.activo = activo;

            }

        }


        /* ---------------------------------------------
           NUEVO
        --------------------------------------------- */

        else {

            const nuevo = {

                id: generarId(),

                nombre: nombre,

                cap: capacidad,

                tipo: tipo,

                activo: activo

            };


            depositos.push(nuevo);


            movimientos[nuevo.id] = [];

        }


        guardar();


        renderizarDepositos();

        renderizarMovimientos();


        cerrarModal();

    }


    /* =====================================================
       ACCIONES DE DEPÓSITOS
    ===================================================== */

    function accionesDepositos(evento) {

        const boton =
            evento.target.closest(
                "[data-accion]"
            );


        if (!boton) {

            return;

        }


        const idDeposito =
            boton.dataset.id;


        const deposito =
            depositos.find(
                (d) => d.id === idDeposito
            );


        if (!deposito) {

            return;

        }


        const accion =
            boton.dataset.accion;


        /* ---------------------------------------------
           EDITAR
        --------------------------------------------- */

        if (accion === "editar") {

            abrirModal(deposito);

            return;

        }


        /* ---------------------------------------------
           ACTIVAR / DESACTIVAR
        --------------------------------------------- */

        if (accion === "activar") {

            deposito.activo =
                !deposito.activo;


            guardar();

            renderizarDepositos();

            renderizarMovimientos();

            return;

        }


        /* ---------------------------------------------
           ELIMINAR
        --------------------------------------------- */

        if (accion === "eliminar") {

            const confirmar =
                confirm(
                    `¿Quieres eliminar el depósito "${deposito.nombre}" y todos sus movimientos?`
                );


            if (!confirmar) {

                return;

            }


            depositos =
                depositos.filter(
                    (d) => d.id !== idDeposito
                );


            delete movimientos[idDeposito];


            guardar();


            renderizarDepositos();

            renderizarMovimientos();

        }

    }


    /* =====================================================
       OBTENER MOVIMIENTOS DE UN DEPÓSITO
    ===================================================== */

    function obtenerMovimientos(deposito) {

        if (!movimientos[deposito.id]) {

            movimientos[deposito.id] = [];

        }


        return movimientos[deposito.id];

    }


    /* =====================================================
       LISTA DE PROCEDENCIAS
       
       Cada fermentador genera:
       
       17/1
       17/2
       17/3
       17/4
    ===================================================== */

   function obtenerProcedencias() {
    const lista = [];

    // Fermentadores activos con sus 4 vueltas
    depositos
        .filter(
            (deposito) =>
                deposito.tipo === "fermentador" &&
                deposito.activo
        )
        .forEach((deposito) => {
            for (let vuelta = 1; vuelta <= 4; vuelta++) {
                lista.push(`${deposito.nombre}/${vuelta}`);
            }
        });

    // Depósitos y procedencias fijas
    for (let numero = 1; numero <= 23; numero++) {
        lista.push(String(numero));
    }

    lista.push("Auxiliar 1");
    lista.push("Auxiliar 2");
    lista.push("Barricas");
    lista.push("H1");
    lista.push("H2");

    return lista;
}


    /* =====================================================
       OPCIONES SELECT
    ===================================================== */

    function crearOpciones(lista, valorSeleccionado) {

        let html =
            `<option value="">
                Seleccionar
             </option>`;


        lista.forEach((valor) => {

            html += `

                <option
                    value="${escapar(valor)}"
                    ${
                        valor === valorSeleccionado
                            ? "selected"
                            : ""
                    }>

                    ${escapar(valor)}

                </option>

            `;

        });


        return html;

    }


    /* =====================================================
       RENDERIZAR MOVIMIENTOS
    ===================================================== */

   function renderizarMovimientos() {

    const contenedor =
        $("movBody");

    const vacio =
        $("movEmpty");

    const activos =
        depositos.filter(
            deposito => deposito.activo
        );

    if (!activos.length) {

        contenedor.innerHTML = "";

        vacio.style.display = "block";

        actualizarTotalesVino();

        actualizarMediasAnalisisAnada();

        return;
    }

    vacio.style.display = "none";

    contenedor.innerHTML =
        activos
            .map(deposito =>
                crearTarjetaDeposito(deposito)
            )
            .join("");

    actualizarTotalesVino();

    actualizarMediasAnalisisAnada();

}

    /* =====================================================
   BUSCADOR DE DEPÓSITOS EN MOVIMIENTOS
===================================================== */

function buscarDepositoMovimientos() {

    const buscador =
        $("buscarDepositoMovimientos");

    const resultados =
        $("resultadosBusquedaDepositos");

    if (!buscador || !resultados) {
        return;
    }

    const texto =
        buscador.value.trim().toLowerCase();

    if (!texto) {
        resultados.innerHTML = "";
        return;
    }

    const encontrados =
        depositos
            .filter(deposito => deposito.activo)
            .filter(deposito =>
                String(deposito.nombre)
                    .toLowerCase()
                    .includes(texto)
            );

    if (!encontrados.length) {

        resultados.innerHTML = `
            <div class="resultado-busqueda-vacio">
                No se ha encontrado ningún depósito.
            </div>
        `;

        return;
    }

    resultados.innerHTML =
        encontrados.map(deposito => `
            <button
                type="button"
                class="resultado-busqueda-deposito"
                data-ir-deposito="${deposito.id}"
            >
                Depósito ${escapar(deposito.nombre)}
            </button>
        `).join("");
}


/* =====================================================
   IR A LA TARJETA DEL DEPÓSITO
===================================================== */

function irADepositoMovimientos(idDeposito) {

    const tarjeta =
        document.getElementById(
            `deposito-mov-${idDeposito}`
        );

    if (!tarjeta) {
        return;
    }

    tarjeta.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    tarjeta.classList.add(
        "deposito-encontrado"
    );

    setTimeout(() => {

        tarjeta.classList.remove(
            "deposito-encontrado"
        );

    }, 2000);
}


/* =====================================================
   TOTALES DE VINOS
===================================================== */

function actualizarTotalesVino() {

    const totalesPorAnada = {};

    /* ==========================================
   TOTAL LITROS DE TODA LA BODEGA
========================================== */

let totalLitrosBodega = 0;

    /* ==========================================
       RECORRER TODOS LOS MOVIMIENTOS
       ========================================== */

    Object.values(movimientos).forEach(lista => {

        if (!Array.isArray(lista)) {
            return;
        }

        lista.forEach(movimiento => {

            const vino = movimiento.vino;
            const litros =
                parseFloat(movimiento.litros) || 0;

                totalLitrosBodega += litros;

            if (!litros || !vino) {
                return;
            }

            /*
             * Si no hay añada, se agrupa como
             * "Sin añada"
             */
            const anada =
                movimiento.anada !== undefined &&
                movimiento.anada !== null &&
                String(movimiento.anada).trim() !== ""
                    ? String(movimiento.anada).trim()
                    : "Sin añada";

            /*
             * Crear la añada si todavía no existe
             */
            if (!totalesPorAnada[anada]) {

                totalesPorAnada[anada] = {
                    "Yema": 0,
                    "Prensa": 0,
                    "pH": 0,
                    "Barricas": 0,
                    "Duelas": 0,
                    "Joven": 0
                };
            }

            /*
             * Sumar los litros al vino
             * correspondiente de esa añada
             */
            if (
                Object.prototype.hasOwnProperty.call(
                    totalesPorAnada[anada],
                    vino
                )
            ) {

                totalesPorAnada[anada][vino] += litros;
            }

        });

    });


    /* ==========================================
       ORDENAR LAS AÑADAS
       ========================================== */

    const anadasOrdenadas =
        Object.keys(totalesPorAnada).sort((a, b) => {

            if (a === "Sin añada") return 1;
            if (b === "Sin añada") return -1;

            return Number(b) - Number(a);
        });


    /* ==========================================
       CONTENEDOR
       ========================================== */

    const contenedor =
        $("totales-vinos-contenido");

    if (!contenedor) {
        return;
    }


    /* ==========================================
       SI NO HAY MOVIMIENTOS
       ========================================== */

    if (!anadasOrdenadas.length) {

        contenedor.innerHTML = `
            <div class="totales-vinos-vacio">
                No hay movimientos con litros registrados.
            </div>
        `;

        return;
    }


    /* ==========================================
       CREAR TARJETAS DE CADA AÑADA
       ========================================== */

    contenedor.innerHTML = `

    <div style="
        color: red;
        font-weight: bold;
        font-size: 18px;
        margin-bottom: 12px;
    ">
        TOTAL LITROS BODEGA:
        ${formatoNumero(totalLitrosBodega, 0)} L
    </div>

    ${
        anadasOrdenadas.map(anada => {

            const totales =
                totalesPorAnada[anada];

            return `
                <div class="total-anada">

                    <div class="total-anada-titulo">
                        Añada ${escapar(anada)}
                    </div>

                    <div class="total-anada-grid">

                        <div class="total-vino">
                            <span>🍇 Yema</span>
                            <strong>
                                ${formatoNumero(totales.Yema, 0)} L
                            </strong>
                        </div>

                        <div class="total-vino">
                            <span>🍇 Prensa</span>
                            <strong>
                                ${formatoNumero(totales.Prensa, 0)} L
                            </strong>
                        </div>

                        <div class="total-vino">
                            <span>🧪 pH</span>
                            <strong>
                                ${formatoNumero(totales.pH, 0)} L
                            </strong>
                        </div>

                        <div class="total-vino">
                            <span>🪵 Barricas</span>
                            <strong>
                                ${formatoNumero(totales.Barricas, 0)} L
                            </strong>
                        </div>

                        <div class="total-vino">
                            <span>🪵 Duelas</span>
                            <strong>
                                ${formatoNumero(totales.Duelas, 0)} L
                            </strong>
                        </div>

                        <div class="total-vino">
                            <span>🍷 Joven</span>
                            <strong>
                                ${formatoNumero(totales.Joven, 0)} L
                            </strong>
                        </div>

                    </div>

                </div>
            `;

            }).join("")
    }

    `;
}

/* =====================================================
   MEDIA DE ANÁLISIS 2 POR AÑADA
===================================================== */

function actualizarMediasAnalisisAnada() {

    const contenedor =
        $("medias-analisis-contenido");

    if (!contenedor) {
        return;
    }

    const mediasPorAnada = {};

    /*
       Solo recorremos depósitos activos.
       Cada depósito aporta sus análisis 2
       repartidos entre sus añadas según sus litros.
    */

    const depositosActivos =
        depositos.filter(deposito => deposito.activo);

    depositosActivos.forEach(deposito => {

        const filas =
            movimientos[deposito.id] || [];

        if (!Array.isArray(filas) || !filas.length) {
            return;
        }

        /*
           Primero calculamos cuántos litros
           corresponden a cada añada en este depósito.
        */

        const litrosPorAnada = {};

        filas.forEach(movimiento => {

            const litros = numero(movimiento.litros);

            if (!litros || litros <= 0 || !movimiento.vino) {
                return;
            }

            const anada =
                movimiento.anada !== undefined &&
                movimiento.anada !== null &&
                String(movimiento.anada).trim() !== ""
                    ? String(movimiento.anada).trim()
                    : "Sin añada";

            if (!litrosPorAnada[anada]) {
                litrosPorAnada[anada] = 0;
            }

            litrosPorAnada[anada] += litros;

        });

        /*
           Recuperamos exclusivamente el análisis 2.
        */

        const analisis =
            deposito.analisis2 || {};

        const alcohol =
            convertirValorAnalisis(analisis.alcohol);

        const ph =
            convertirValorAnalisis(analisis.ph);

        const acidez =
            convertirValorAnalisis(analisis.acidez);

        /*
           Repartimos los valores del análisis
           proporcionalmente a los litros de cada añada.
        */

        Object.entries(litrosPorAnada).forEach(
            ([anada, litros]) => {

                if (!mediasPorAnada[anada]) {

                    mediasPorAnada[anada] = {
                        litros: 0,

                        alcoholSuma: 0,
                        alcoholLitros: 0,

                        acidezSuma: 0,
                        acidezLitros: 0,

                        phSuma: 0,
                        phLitros: 0
                    };

                }

                const datos =
                    mediasPorAnada[anada];

                datos.litros += litros;

                /*
                   Alcohol: media ponderada por litros.
                */

                if (
                    alcohol !== null &&
                    alcohol >= 0
                ) {

                    datos.alcoholSuma +=
                        alcohol * litros;

                    datos.alcoholLitros += litros;

                }

                /*
                   Acidez total: media ponderada por litros.
                */

                if (
                    acidez !== null &&
                    acidez >= 0
                ) {

                    datos.acidezSuma +=
                        acidez * litros;

                    datos.acidezLitros += litros;

                }

                /*
                   pH: se pondera la actividad del hidrógeno,
                   no se hace una media aritmética directa.
                */

                if (
                    ph !== null &&
                    ph > 0 &&
                    ph <= 14
                ) {

                    datos.phSuma +=
                        Math.pow(10, -ph) * litros;

                    datos.phLitros += litros;

                }

            }
        );

    });


    /*
       Ordenar las añadas de mayor a menor.
    */

    const anadasOrdenadas =
        Object.keys(mediasPorAnada).sort((a, b) => {

            if (a === "Sin añada") return 1;
            if (b === "Sin añada") return -1;

            return Number(b) - Number(a);

        });


    if (!anadasOrdenadas.length) {

        contenedor.innerHTML = `
            <div class="totales-vinos-vacio">
                No hay litros registrados en depósitos activos.
            </div>
        `;

        return;
    }


    /*
       Crear las tarjetas de resultados.
    */

    contenedor.innerHTML = anadasOrdenadas.map(anada => {

        const datos =
            mediasPorAnada[anada];

        const mediaAlcohol =
            datos.alcoholLitros > 0
                ? datos.alcoholSuma / datos.alcoholLitros
                : null;

        const mediaAcidez =
            datos.acidezLitros > 0
                ? datos.acidezSuma / datos.acidezLitros
                : null;

        const mediaPH =
            datos.phLitros > 0
                ? -Math.log10(
                    datos.phSuma / datos.phLitros
                  )
                : null;


        return `
            <div class="total-anada">

                <div class="total-anada-titulo">
                    Añada ${escapar(anada)}
                </div>

                <div class="total-anada-grid">

                    <div class="total-vino">
                        <span>🍷 Litros Considerados</span>
                        <strong>
                            ${formatoNumero(datos.litros, 0)} L
                        </strong>
                    </div>

                    <div class="total-vino">
                        <span>🍷 Grado Alcohólico Medio</span>
                        <strong>
                            ${
                                mediaAlcohol !== null
                                    ? formatoNumero(mediaAlcohol, 2) + " % Vol"
                                    : "Sin datos"
                            }
                        </strong>
                    </div>

                    <div class="total-vino">
                        <span>🧪 pH Medio Estimado</span>
                        <strong>
                            ${
                                mediaPH !== null
                                    ? formatoNumero(mediaPH, 2)
                                    : "Sin datos"
                            }
                        </strong>
                    </div>

                    <div class="total-vino">
                        <span>🧪 Acidez Total Media</span>
                        <strong>
                            ${
                                mediaAcidez !== null
                                    ? formatoNumero(mediaAcidez, 2) + " g/L"
                                    : "Sin datos"
                            }
                        </strong>
                    </div>

                </div>

            </div>
        `;

    }).join("");

}


/* =====================================================
   CONVERTIR VALORES DEL ANÁLISIS A NÚMEROS
===================================================== */

function convertirValorAnalisis(valor) {

    if (
        valor === undefined ||
        valor === null ||
        String(valor).trim() === ""
    ) {
        return null;
    }

    const resultado =
        Number(
            String(valor)
                .trim()
                .replace(",", ".")
        );

    return Number.isFinite(resultado)
        ? resultado
        : null;
}


    /* =====================================================
       CREAR TARJETA DE DEPÓSITO
    ===================================================== */

    function crearTarjetaDeposito(deposito) {

        const filas =
            obtenerMovimientos(deposito);


        const totalLitros =
            filas.reduce(
                (total, fila) =>
                    total + numero(fila.litros),
                0
            );


        const procedencias =
            obtenerProcedencias();


        let filasHTML = "";


        if (!filas.length) {

            filasHTML = `

                <tr>

                    <td
                        colspan="7"
                        style="
                            text-align:center;
                            color:#68757b;
                            padding:20px;">

                        No hay movimientos.
                        Pulsa "Añadir fila".

                    </td>

                </tr>

            `;

        }


        else {

            filasHTML =
                filas.map((fila) => {

                    const litros =
                        numero(fila.litros);


                    const porcentaje =
                        totalLitros > 0
                            ? litros /
                              totalLitros *
                              100
                            : 0;


                    return `

                        <tr>

                            <!-- PROCEDENCIA -->

                            <td>

                                <select

                                    data-campo="procedencia"

                                    data-deposito="${deposito.id}"

                                    data-fila="${fila.id}">

                                    ${crearOpciones(
                                        procedencias,
                                        fila.procedencia
                                    )}

                                </select>

                            </td>


                            <!-- VINO -->

                            <td>

                                <select

                                    data-campo="vino"

                                    data-deposito="${deposito.id}"

                                    data-fila="${fila.id}">

                                    <option
                                        value="Yema"
                                        ${
                                            fila.vino === "Yema"
                                                ? "selected"
                                                : ""
                                        }>

                                        Yema

                                    </option>


                                    <option
                                        value="Prensa"
                                        ${
                                            fila.vino === "Prensa"
                                                ? "selected"
                                                : ""
                                        }>

                                        Prensa

                                    </option>


                                    <option
                                        value="pH"
                                        ${
                                            fila.vino === "pH"
                                                ? "selected"
                                                : ""
                                        }>

                                        pH

                                    </option>

                                    <option value="Barricas" ${fila.vino === "Barricas" ? "selected" : ""}>Barricas</option>
                                    <option value="Duelas" ${fila.vino === "Duelas" ? "selected" : ""}>Duelas</option>
                                    <option value="Joven" ${fila.vino === "Joven" ? "selected" : ""}>Joven</option>

                                </select>

                            </td>


                            <!-- LITROS -->

                            <td>

                                <input

                                    type="number"

                                    min="0"

                                    step="0.01"

                                    value="${litros || ""}"

                                    inputmode="decimal"

                                    data-campo="litros"

                                    data-deposito="${deposito.id}"

                                    data-fila="${fila.id}">

                            </td>

                            <!-- AÑADA -->
                            <td>
    <input
        type="number"
        min="1900"
        max="2100"
        step="1"
        value="${fila.anada || ""}"
        placeholder="Añada"
        inputmode="numeric"
        data-campo="anada"
        data-deposito="${deposito.id}"
        data-fila="${fila.id}">
                           </td>


                            <!-- VARIEDAD -->

                            <td>

                                <input

                                    type="text"

                                    value="${escapar(
                                        fila.variedad || ""
                                    )}"

                                    placeholder="Variedad"

                                    data-campo="variedad"

                                    data-deposito="${deposito.id}"

                                    data-fila="${fila.id}">

                            </td>


                            <!-- PORCENTAJE -->

                            <td class="percent">

                                ${formatoNumero(
                                    porcentaje,
                                    2
                                )} %

                            </td>


                            <!-- ACCIÓN -->

                            <td>

                                <button

                                    class="delete-row"

                                    title="Eliminar fila"

                                    data-eliminar-fila="true"

                                    data-deposito="${deposito.id}"

                                    data-fila="${fila.id}">

                                    ×

                                </button>

                            </td>

                        </tr>

                    `;

                }).join("");

        }


        return `

            <article
    class="deposit-card"
    id="deposito-mov-${deposito.id}"
>


                <!-- CABECERA -->

               <div class="deposit-header">

    <div class="deposit-title-row">

        <div>

            <h3>
                Depósito ${escapar(deposito.nombre)}
            </h3>

            <div class="deposit-meta">

                Capacidad:

                <b>
                    ${formatoNumero(deposito.cap)}
                    L
                </b>

                ·

                Tipo:

                <b>

                    ${
                        deposito.tipo === "fermentador"
                            ? "Fermentador"
                            : "Almacenamiento"
                    }

                </b>

            </div>

        </div>


        <div class="deposit-specifications">

            <label>
                Especificaciones
            </label>

            <input
                type="text"
                placeholder="Características o especificaciones..."
                value="${escapar(deposito.especificaciones || "")}"
                data-especificaciones="${deposito.id}"
            >

        </div>

    </div>

</div>



                <div class="deposit-content">


                    <!-- TABLA MOVIMIENTOS -->

                    <div class="table-container">

                        <table class="movement-table">

                            <thead>

                                <tr>

                                    <th>
                                        Procedencia
                                    </th>

                                    <th>
                                        Vino
                                    </th>

                                    <th>
                                        Litros
                                    </th>

                                    <th>
                                        Añada
                                    </th>

                                    <th>
                                        Variedad Uva / Características
                                    </th>

                                    <th>
                                        %
                                    </th>

                                    <th>
                                        Acción
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                ${filasHTML}

                            </tbody>

                        </table>

                    </div>



                    <!-- PIE MOVIMIENTOS -->

                    <div class="movement-footer">


                        <button

                            class="btn btn-outline"

                            data-anadir-fila="true"

                            data-deposito="${deposito.id}">

                            ＋ Añadir fila

                        </button>



                        <div class="totals">

                            <span>

                                Litros:

                                <strong>

                                    ${formatoNumero(
                                        totalLitros,
                                        
                                    )} L

                                </strong>

                            </span>


                            <span>

                                Porcentaje:

                                <strong>
                                    100,00 %
                                </strong>

                            </span>

                        </div>


                    </div>



                   <!-- ANÁLISIS -->

<div class="analysis">
    <h4>
        Informe de Análisis
    </h4>

    <table>
        <thead>
            <tr>
                <th>Parámetro</th>
                <th>Análisis 1 (Antes FM)</th>
                <th>Análisis 2 (Después FM)</th>
            </tr>
            <tr>
                <th>Fecha</th>

               <td>
  <div class="fecha-analisis-control">
    <input
      type="date"
      value="${escapar(deposito.analisis1?.fecha || "")}"
      data-analisis-fecha="analisis1"
      data-deposito="${deposito.id}">
    <button
      type="button"
      class="btn-borrar-fecha"
      data-borrar-fecha-analisis="analisis1"
      data-deposito="${deposito.id}"
      title="Borrar fecha">×</button>
  </div>
</td>

               <td>
  <div class="fecha-analisis-control">
    <input
      type="date"
      value="${escapar(deposito.analisis2?.fecha || "")}"
      data-analisis-fecha="analisis2"
      data-deposito="${deposito.id}">
    <button
      type="button"
      class="btn-borrar-fecha"
      data-borrar-fecha-analisis="analisis2"
      data-deposito="${deposito.id}"
      title="Borrar fecha">×</button>
  </div>
</td>
            </tr>
        </thead>

        <tbody>

            ${crearCampoAnalisis(
                deposito,
                "glucosa",
                "Glucosa + Fructosa (g/L)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "reductores",
                "Azúcares Reductores (g/L)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "alcohol",
                "Grado Alcohólico (% Vol)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "ph",
                "pH (Ud.)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "acidez",
                "Acidez Total (g/L Tartárico)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "acetico",
                "Ácido Acético (g/L Acético)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "malico",
                "Ácido Málico (g/L)"
            )}

            ${crearCampoAnalisis(
                deposito,
                "sulfurosoLibre",
                "Sulfuroso Libre (mg/L)"
)}

             </tbody>
    </table>

    <div class="analysis-comment">
        <label for="comentario-analisis-${deposito.id}">
            COMENTARIO
        </label>

        <textarea
            id="comentario-analisis-${deposito.id}"
            placeholder="Escribe aquí un comentario sobre el análisis..."
            data-analisis-comentario="${deposito.id}"
            rows="3"
        >${escapar(deposito.comentarioAnalisis || "")}</textarea>
    </div>

</div>

                </div>

            </article>

        `;

    }


    /* =====================================================
       CAMPOS DE ANÁLISIS
    ===================================================== */

   function crearCampoAnalisis(
    deposito,
    clave,
    titulo
) {

    const analisis1 =
        deposito.analisis1 || {};

    const analisis2 =
        deposito.analisis2 || {};

    const valor1 =
        analisis1[clave] || "";

    const valor2 =
        analisis2[clave] || "";

    return `
        <tr>

            <th>
                ${titulo}
            </th>

            <td>
                <input
                    type="text"
                    inputmode="decimal"
                    value="${escapar(valor1)}"
                    data-analisis="${clave}"
                    data-analisis-bloque="analisis1"
                    data-deposito="${deposito.id}">
            </td>

            <td>
                <input
                    type="text"
                    inputmode="decimal"
                    value="${escapar(valor2)}"
                    data-analisis="${clave}"
                    data-analisis-bloque="analisis2"
                    data-deposito="${deposito.id}">
            </td>

        </tr>
    `;
}


/* =====================================================
   COMPROBAR CAPACIDAD DEL DEPÓSITO
===================================================== */

function comprobarCapacidadDeposito(idDeposito) {

    const deposito =
        depositos.find(
            (d) => d.id === idDeposito
        );

    if (!deposito) {
        return;
    }

    /* Capacidad máxima del depósito */
    const capacidad =
        numero(deposito.cap);

    if (!capacidad || capacidad <= 0) {
        return;
    }

    /* Movimientos del depósito */
    const filas =
        movimientos[idDeposito] || [];

    /* Sumar todos los litros */
    const totalLitros =
        filas.reduce(
            (total, fila) =>
                total + numero(fila.litros),
            0
        );

    /* Comprobar si se supera la capacidad */
    if (totalLitros > capacidad) {

        alert(
            "⚠️ CAPACIDAD SUPERADA\n\n" +
            "Depósito: " +
            deposito.nombre +
            "\n\n" +
            "Capacidad máxima: " +
            formatoNumero(capacidad, 0) +
            " L\n" +
            "Litros introducidos: " +
            formatoNumero(totalLitros, 0) +
            " L\n\n" +
            "Exceso: " +
            formatoNumero(
                totalLitros - capacidad,
                0
            ) +
            " L"
        );

    }

}


    /* =====================================================
       EVENTOS DE MOVIMIENTOS
    ===================================================== */

    function manejarMovimientos(evento) {

        const elemento =
            evento.target;


        /* ---------------------------------------------
           AÑADIR FILA
        --------------------------------------------- */

        const botonAnadir =
            elemento.closest(
                "[data-anadir-fila]"
            );


        if (botonAnadir) {

            const idDeposito =
                botonAnadir.dataset.deposito;


            if (!movimientos[idDeposito]) {

                movimientos[idDeposito] = [];

            }


            movimientos[idDeposito].push({

                id: generarId(),

                procedencia: "",

                vino: "Yema",

                litros: 0,

                anada: "",

                variedad: ""

            });


            guardar();


            renderizarMovimientos();


            return;

        }


        /* ---------------------------------------------
           ELIMINAR FILA
        --------------------------------------------- */

        const botonEliminar =
            elemento.closest(
                "[data-eliminar-fila]"
            );


        if (botonEliminar) {

            const idDeposito =
                botonEliminar.dataset.deposito;


            const idFila =
                botonEliminar.dataset.fila;


            if (!movimientos[idDeposito]) {

                return;

            }


            movimientos[idDeposito] =
                movimientos[idDeposito]
                    .filter(
                        (fila) =>
                            fila.id !== idFila
                    );


            guardar();


            renderizarMovimientos();


            return;

        }

        /* ---------------------------------------------
   ESPECIFICACIONES DEL DEPÓSITO
--------------------------------------------- */

if (
    elemento.dataset &&
    elemento.dataset.especificaciones
) {

    const idDeposito =
        elemento.dataset.especificaciones;

    const deposito =
        depositos.find(
            (d) => d.id === idDeposito
        );

    if (!deposito) {
        return;
    }

    deposito.especificaciones =
        elemento.value;

    guardar();

    return;
}

/* ---------------------------------------------
   BORRAR FECHA DE ANÁLISIS
--------------------------------------------- */

const botonBorrarFecha = elemento.closest(
    "[data-borrar-fecha-analisis]"
);

if (botonBorrarFecha) {

    const idDeposito =
        botonBorrarFecha.dataset.deposito;

    const bloque =
        botonBorrarFecha.dataset.borrarFechaAnalisis;

    const deposito = depositos.find(
        (d) => String(d.id) === String(idDeposito)
    );

    if (!deposito) return;

    if (!deposito[bloque]) {
        deposito[bloque] = {};
    }

    deposito[bloque].fecha = "";

    guardar();

    const tarjeta = botonBorrarFecha.closest(".deposit-card");

    const campoFecha = tarjeta?.querySelector(
        `[data-analisis-fecha="${bloque}"]`
    );

    if (campoFecha) {
        campoFecha.value = "";
    }

    return;
}


        /* ---------------------------------------------
           CAMPO DE ANÁLISIS
        --------------------------------------------- */

        /* ---------------------------------------------
   CAMPOS DE ANÁLISIS
--------------------------------------------- */

if (
    elemento.dataset &&
    elemento.dataset.analisis
) {

    const idDeposito =
        elemento.dataset.deposito;

    const clave =
        elemento.dataset.analisis;

    const bloque =
        elemento.dataset.analisisBloque;

    const deposito =
        depositos.find(
            (d) =>
                d.id === idDeposito
        );

    if (!deposito) {
        return;
    }

    // Determinar qué análisis estamos modificando
    if (bloque === "analisis1") {

        if (!deposito.analisis1) {
            deposito.analisis1 = {
                fecha: "",
                glucosa: "",
                reductores: "",
                alcohol: "",
                ph: "",
                acidez: "",
                acetico: "",
                malico: "",
                sulfurosoLibre: ""
            };
        }

        deposito.analisis1[clave] =
            elemento.value;

    } else if (bloque === "analisis2") {

        if (!deposito.analisis2) {
            deposito.analisis2 = {
                fecha: "",
                glucosa: "",
                reductores: "",
                alcohol: "",
                ph: "",
                acidez: "",
                acetico: "",
                malico: "",
                sulfurosoLibre: ""
            };
        }

        deposito.analisis2[clave] =
            elemento.value;
    }

    guardar();

    return;
}

/* ---------------------------------------------
   FECHA DE ANÁLISIS
--------------------------------------------- */

if (
    elemento.dataset &&
    elemento.dataset.analisisFecha
) {

    const idDeposito =
        elemento.dataset.deposito;

    const bloque =
        elemento.dataset.analisisFecha;

    const deposito =
        depositos.find(
            (d) =>
                d.id === idDeposito
        );

    if (!deposito) {
        return;
    }

    if (bloque === "analisis1") {

        if (!deposito.analisis1) {
            deposito.analisis1 = {};
        }

        deposito.analisis1.fecha =
            elemento.value;

    } else if (bloque === "analisis2") {

        if (!deposito.analisis2) {
            deposito.analisis2 = {};
        }

        deposito.analisis2.fecha =
            elemento.value;
    }

    guardar();

    return;
}

/* ---------------------------------------------
   COMENTARIO DEL ANÁLISIS
--------------------------------------------- */

if (
    elemento.matches &&
    elemento.matches("[data-analisis-comentario]")
) {

    const idDeposito =
        elemento.dataset.deposito;

    const deposito =
        depositos.find(
            (d) =>
                d.id === idDeposito
        );

    if (!deposito) {
        return;
    }

    deposito.comentarioAnalisis =
        elemento.value;

    guardar();

    return;
}

        /* ---------------------------------------------
           CAMPO DE MOVIMIENTO
        --------------------------------------------- */

        if (
            elemento.dataset &&
            elemento.dataset.campo
        ) {

            const idDeposito =
                elemento.dataset.deposito;


            const idFila =
                elemento.dataset.fila;


            const campo =
                elemento.dataset.campo;


            const filas =
                movimientos[idDeposito];


            if (!filas) {

                return;

            }


            const fila =
                filas.find(
                    (f) =>
                        f.id === idFila
                );


            if (!fila) {

                return;

            }


        
if (campo === "litros") {

    fila.litros =
        numero(elemento.value);

    comprobarCapacidadDeposito(
        idDeposito
    );

}



            else {

                fila[campo] =
                    elemento.value;

            }


            /*
             * Guardamos inmediatamente.
             *
             * IMPORTANTE:
             * No reconstruimos la tabla mientras
             * se escribe para no cerrar el teclado
             * del móvil.
             */

            guardar();


            /*
             * El porcentaje solamente necesita
             * recalcularse cuando terminamos de
             * modificar los litros.
             */

            if (
                campo === "litros" &&
                evento.type === "change"
            ) {

                renderizarMovimientos();

            }

        }

    }


    /* =====================================================
       EXPORTAR PDF
    ===================================================== */


function exportarPDF() {

    if (!window.jspdf) {
        alert(
            "No se pudo cargar la librería PDF. " +
            "Comprueba la conexión a Internet y vuelve a intentarlo."
        );
        return;
    }

    const activos =
        depositos.filter(
            (deposito) =>
                deposito.activo
        );

    if (!activos.length) {
        alert(
            "No hay depósitos activos para exportar."
        );
        return;
    }

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF();

    /* =====================================================
       PRIMERA PÁGINA: TOTALES POR AÑADA
       ===================================================== */

    crearPaginaTotalesAnadasPDF(pdf);

    /* =====================================================
       PÁGINAS DE LOS DEPÓSITOS
       ===================================================== */

    activos.forEach(
        (deposito) => {

            pdf.addPage();

            crearPaginaPDF(
                pdf,
                deposito
            );

        }
    );

    const fechaPDF = new Date();

const dia = String(fechaPDF.getDate()).padStart(2, "0");
const mes = String(fechaPDF.getMonth() + 1).padStart(2, "0");
const anio = fechaPDF.getFullYear();

const nombreArchivo = `Informe Depositos (${dia}-${mes}-${anio}).pdf`;

pdf.save(nombreArchivo);

}

/* =====================================================
   TOTALES DE VINO POR AÑADA PARA PDF
   ===================================================== */

function obtenerTotalesVinoPorAnadaPDF() {

    const totales = {};

    const tiposVino = [
        "Yema",
        "Prensa",
        "pH",
        "Barricas",
        "Duelas",
        "Joven"
    ];

    depositos
        .filter(deposito => deposito.activo)
        .forEach(deposito => {

            const filas = obtenerMovimientos(deposito);

            filas.forEach(fila => {

                const anada =
                    fila.anada !== undefined &&
                    fila.anada !== null &&
                    String(fila.anada).trim() !== ""
                        ? String(fila.anada).trim()
                        : "Sin añada";

                const vino = fila.vino;

                if (!tiposVino.includes(vino)) {
                    return;
                }

                if (!totales[anada]) {

                    totales[anada] = {
                        Yema: 0,
                        Prensa: 0,
                        pH: 0,
                        Barricas: 0,
                        Duelas: 0,
                        Joven: 0
                    };

                }

                totales[anada][vino] += numero(fila.litros);

            });

        });

    const anadas = Object.keys(totales);

    anadas.sort((a, b) => {

        if (a === "Sin añada") return 1;
        if (b === "Sin añada") return -1;

        return Number(b) - Number(a);

    });

    return {
        totales,
        anadas
    };

}


/* =====================================================
   CREAR PÁGINA DE TOTALES DE VINO POR AÑADA
   ===================================================== */

function crearPaginaTotalesAnadasPDF(pdf) {

    const margen = 12;

    let y = 15;

    const datosAnadas =
        obtenerTotalesVinoPorAnadaPDF();

    const totalesAnada =
        datosAnadas.totales;

    const anadas =
        datosAnadas.anadas;

    if (anadas.length === 0) {
        return;
    }

    pdf.setFontSize(12);

    pdf.setFont(
        "helvetica",
        "bold"
    );


pdf.text(
    "TOTALES DE VINO POR AÑADA",
    margen,
    y
);

y += 7;

/* ==========================================
   TOTAL LITROS DE TODA LA BODEGA
   ========================================== */

const totalLitrosBodega =
    Object.values(totalesAnada)
        .reduce(
            (totalAnada, datos) =>
                totalAnada +
                datos.Yema +
                datos.Prensa +
                datos.pH +
                datos.Barricas +
                datos.Duelas +
                datos.Joven,
            0
        );

pdf.setFontSize(10);

pdf.setFont(
    "helvetica",
    "bold"
);

/* Aplicar color rojo al texto */
pdf.setTextColor(255, 0, 0);

pdf.text(
    "TOTAL LITROS BODEGA: " +
    formatoNumero(totalLitrosBodega, 0) +
    " L",
    margen,
    y
);

/* Restablecer el color negro */
pdf.setTextColor(0, 0, 0);

y += 8;

    const columnasAnada = [
        {
            titulo: "Añada",
            ancho: 28
        },
        {
            titulo: "Yema",
            ancho: 25
        },
        {
            titulo: "Prensa",
            ancho: 25
        },
        {
            titulo: "pH",
            ancho: 22
        },
        {
            titulo: "Barricas",
            ancho: 28
        },
        {
            titulo: "Duelas",
            ancho: 28
        },
        {
            titulo: "Joven",
            ancho: 28
        }
    ];

    const altoCabeceraAnada = 7;
    const altoFilaAnada = 6;

    let xAnada = margen;

    pdf.setFontSize(7);

    pdf.setFont(
        "helvetica",
        "bold"
    );

    /* CABECERA */

    columnasAnada.forEach(
        (columna) => {

            pdf.setFillColor(
                220,
                239,
                220
            );

            pdf.rect(
                xAnada,
                y,
                columna.ancho,
                altoCabeceraAnada,
                "FD"
            );

            pdf.text(
                columna.titulo,
                xAnada + 2,
                y + 4.5
            );

            xAnada += columna.ancho;

        }
    );

    y += altoCabeceraAnada;

    /* FILAS */

    pdf.setFont(
        "helvetica",
        "normal"
    );

    anadas.forEach(
        (anada) => {

            xAnada = margen;

            const datos =
                totalesAnada[anada];

            const valoresAnada = [

                anada,

                formatoNumero(
                    datos.Yema,
                    0
                ) + " L",

                formatoNumero(
                    datos.Prensa,
                    0
                ) + " L",

                formatoNumero(
                    datos.pH,
                    0
                ) + " L",

                formatoNumero(
                    datos.Barricas,
                    0
                ) + " L",

                formatoNumero(
                    datos.Duelas,
                    0
                ) + " L",

                formatoNumero(
                    datos.Joven,
                    0
                ) + " L"

            ];

            columnasAnada.forEach(
                (columna, indice) => {

                    pdf.rect(
                        xAnada,
                        y,
                        columna.ancho,
                        altoFilaAnada
                    );

                    pdf.text(
                        String(
                            valoresAnada[indice] || ""
                        ),
                        xAnada + 2,
                        y + 4.2
                    );

                    xAnada += columna.ancho;

                }
            );

            y += altoFilaAnada;

        }
    );

    // AÑADIR MEDIAS DE ANÁLISIS DEBAJO DE LOS LITROS

    y += 9;

    crearMediasAnalisisAnadasPDF(pdf, y);

}


/* =====================================================
   MEDIAS DE ANÁLISIS POR AÑADA PARA PDF
===================================================== */

function crearMediasAnalisisAnadasPDF(pdf, y) {

    const margen = 12;

    const mediasPorAnada = {};

    // RECORRER DEPÓSITOS ACTIVOS

    depositos
        .filter(deposito => deposito.activo)
        .forEach(deposito => {

            const filas = movimientos[deposito.id] || [];

            if (!Array.isArray(filas) || !filas.length) {
                return;
            }

            const litrosPorAnada = {};

            filas.forEach(movimiento => {

                const litros = numero(movimiento.litros);

                if (!litros || litros <= 0 || !movimiento.vino) {
                    return;
                }

                const anada =
                    movimiento.anada !== undefined &&
                    movimiento.anada !== null &&
                    String(movimiento.anada).trim() !== ""
                        ? String(movimiento.anada).trim()
                        : "Sin añada";

                litrosPorAnada[anada] =
                    (litrosPorAnada[anada] || 0) + litros;

            });

            const analisis = deposito.analisis2 || {};

            const alcohol =
                convertirValorAnalisis(analisis.alcohol);

            const ph =
                convertirValorAnalisis(analisis.ph);

            const acidez =
                convertirValorAnalisis(analisis.acidez);

            Object.entries(litrosPorAnada).forEach(
                ([anada, litros]) => {

                    if (!mediasPorAnada[anada]) {

                        mediasPorAnada[anada] = {
                            litros: 0,

                            alcoholSuma: 0,
                            alcoholLitros: 0,

                            acidezSuma: 0,
                            acidezLitros: 0,

                            phSuma: 0,
                            phLitros: 0
                        };

                    }

                    const datos = mediasPorAnada[anada];

                    datos.litros += litros;

                    if (alcohol !== null && alcohol >= 0) {

                        datos.alcoholSuma += alcohol * litros;
                        datos.alcoholLitros += litros;

                    }

                    if (acidez !== null && acidez >= 0) {

                        datos.acidezSuma += acidez * litros;
                        datos.acidezLitros += litros;

                    }

                    if (ph !== null && ph > 0 && ph <= 14) {

                        datos.phSuma += Math.pow(10, -ph) * litros;
                        datos.phLitros += litros;

                    }

                }
            );

        });


    // ORDENAR AÑADAS

    const anadas = Object.keys(mediasPorAnada).sort((a, b) => {

        if (a === "Sin añada") return 1;
        if (b === "Sin añada") return -1;

        return Number(b) - Number(a);

    });

    if (!anadas.length) {
        return;
    }


    // TÍTULO

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);

    pdf.text(
        "MEDIA DE ANÁLISIS POR AÑADA",
        margen,
        y
    );

    y += 7;


    // COLUMNAS

    const columnas = [
        { titulo: "Añada", ancho: 30 },
        { titulo: "Litros Considerados", ancho: 38 },
        { titulo: "Alcohol Medio", ancho: 38 },
        { titulo: "pH Estimado", ancho: 35 },
        { titulo: "Acidez Media", ancho: 43 }
    ];

    const altoCabecera = 7;
    const altoFila = 7;

    let x = margen;

    pdf.setFontSize(7);
    pdf.setFont("helvetica", "bold");

    // CABECERA

    columnas.forEach(columna => {

        pdf.setFillColor(220, 239, 220);

        pdf.rect(
            x,
            y,
            columna.ancho,
            altoCabecera,
            "FD"
        );

        pdf.text(
            columna.titulo,
            x + 2,
            y + 4.5
        );

        x += columna.ancho;

    });

    y += altoCabecera;


    // FILAS DE RESULTADOS

    pdf.setFont("helvetica", "normal");

    anadas.forEach(anada => {

        const datos = mediasPorAnada[anada];

        const mediaAlcohol =
            datos.alcoholLitros > 0
                ? datos.alcoholSuma / datos.alcoholLitros
                : null;

        const mediaPH =
            datos.phLitros > 0
                ? -Math.log10(datos.phSuma / datos.phLitros)
                : null;

        const mediaAcidez =
            datos.acidezLitros > 0
                ? datos.acidezSuma / datos.acidezLitros
                : null;

        const valores = [

            anada,

            formatoNumero(datos.litros, 0) + " L",

            mediaAlcohol !== null
                ? formatoNumero(mediaAlcohol, 2) + " % Vol"
                : "Sin datos",

            mediaPH !== null
                ? formatoNumero(mediaPH, 2)
                : "Sin datos",

            mediaAcidez !== null
                ? formatoNumero(mediaAcidez, 2) + " g/L"
                : "Sin datos"

        ];

        x = margen;

        columnas.forEach((columna, indice) => {

            pdf.rect(
                x,
                y,
                columna.ancho,
                altoFila
            );

            pdf.text(
                String(valores[indice]),
                x + 2,
                y + 4.5
            );

            x += columna.ancho;

        });

        y += altoFila;

    });

}



    /* =====================================================
       CREAR PÁGINA PDF
    ===================================================== */

    function crearPaginaPDF(
    pdf,
    deposito,
    esPrimeraPagina = false
) {

        const margen = 12;

        const anchoPagina = 210;

        const anchoContenido =
            anchoPagina -
            margen * 2;


        let y = 15;


        /* ---------------------------------------------
           TÍTULO
        --------------------------------------------- */

        pdf.setFontSize(16);

        pdf.setFont(
            "helvetica",
            "bold"
        );


        pdf.text(
            "Depósito " +
            String(deposito.nombre),
            margen,
            y
        );


        y += 7;

        


       /* ---------------------------------------------
   INFORMACIÓN DEPÓSITO
--------------------------------------------- */

pdf.setFontSize(9);

/* CAPACIDAD */
pdf.setFont(
    "helvetica",
    "bold"
);

pdf.text(
    "Capacidad:",
    margen,
    y
);

pdf.setFont(
    "helvetica",
    "normal"
);

pdf.text(
    `${formatoNumero(deposito.cap)} L`,
    margen + 21,
    y
);


/* TIPO */
pdf.setFont(
    "helvetica",
    "bold"
);

pdf.text(
    "Tipo:",
    margen + 60,
    y
);

pdf.setFont(
    "helvetica",
    "normal"
);

pdf.text(
    deposito.tipo === "fermentador"
        ? "Fermentador"
        : "Almacenamiento",
    margen + 71,
    y
);

y += 5;


/* ---------------------------------------------
   ESPECIFICACIONES
--------------------------------------------- */

pdf.setFont(
    "helvetica",
    "bold"
);

pdf.text(
    "Especificaciones:",
    margen,
    y
);

pdf.setFont(
    "helvetica",
    "normal"
);

pdf.text(
    String(
        deposito.especificaciones || ""
    ),
    margen + 32,
    y
);

y += 8;


        /* ---------------------------------------------
           MOVIMIENTOS
        --------------------------------------------- */

        const filas =
            obtenerMovimientos(deposito);


        const totalLitros =
            filas.reduce(
                (total, fila) =>
                    total +
                    numero(fila.litros),
                0
            );


        const columnas = [

    {
        titulo: "Procedencia",
        ancho: 30
    },

    {
        titulo: "Vino",
        ancho: 22
    },

    {
        titulo: "Litros",
        ancho: 22
    },

    {
        titulo: "Añada",
        ancho: 20
    },

    {
        titulo: "Variedad Uva / Características",
        ancho: 52
    },

    {
        titulo: "% Porcentaje",
        ancho: 40
    }

];


        const altoCabecera = 8;

        const altoFila = 7;


        let x = margen;


      /* ---------------------------------------------
   CABECERAS
--------------------------------------------- */

pdf.setFontSize(8);

pdf.setFont(
    "helvetica",
    "bold"
);

columnas.forEach(
    (columna) => {

        /* COLOR DE FONDO */
        pdf.setFillColor(
            220,
            239,
            220
        );

        pdf.rect(
            x,
            y,
            columna.ancho,
            altoCabecera,
            "FD"
        );

        pdf.text(
            columna.titulo,
            x + 2,
            y + 5
        );

        x += columna.ancho;
    }
);

/* VOLVER A BLANCO */
pdf.setFillColor(
    255,
    255,
    255
);

y += altoCabecera;


        /* ---------------------------------------------
           FILAS
        --------------------------------------------- */

        pdf.setFont(
            "helvetica",
            "normal"
        );


        filas.forEach(
            (fila) => {

                x = margen;


                const porcentaje =
                    totalLitros > 0
                        ? numero(fila.litros) /
                          totalLitros *
                          100
                        : 0;


               const valores = [

    fila.procedencia || "",

    fila.vino || "",

    formatoNumero(
        fila.litros,
        0
    ),

    fila.anada || "",

    fila.variedad || "",

    formatoNumero(
        porcentaje,
        2
    ) + " %"

];


                columnas.forEach(
                    (columna, indice) => {

                        pdf.rect(
                            x,
                            y,
                            columna.ancho,
                            altoFila
                        );


                        let texto =
                            String(
                                valores[indice]
                                || ""
                            );


                        /*
                         * Evitamos que un texto
                         * demasiado largo salga
                         * fuera de la celda.
                         */

                        if (
                            texto.length > 30
                        ) {

                            texto =
                                texto.substring(
                                    0,
                                    30
                                ) + "...";

                        }


                        pdf.text(
                            texto,
                            x + 2,
                            y + 4.8
                        );


                        x += columna.ancho;

                    }
                );


                y += altoFila;

            }
        );


      /* ---------------------------------------------
   TOTAL
--------------------------------------------- */

pdf.setFont(
    "helvetica",
    "bold"
);

/* COLOR AZUL CLARO */
pdf.setFillColor(
    204,
    229,
    255
);

/* MANTENER EXACTAMENTE
   LAS MISMAS DIMENSIONES
   QUE TENÍA LA FILA ORIGINAL */

pdf.rect(
    margen,
    y,
    anchoContenido,
    8,
    "FD"
);

pdf.text(
    "TOTAL",
    margen + 2,
    y + 5
);

pdf.text(
    formatoNumero(
        totalLitros,
        0
    ) + " L",
    margen + 54,
    y + 5
);

pdf.text(
    "100,00 %",
    margen + 148,
    y + 5
);

/* VOLVER A BLANCO */
pdf.setFillColor(
    255,
    255,
    255
);

y += 14;


        /* ---------------------------------------------
   ANÁLISIS
--------------------------------------------- */

pdf.setFontSize(12);

pdf.text(
    "Informe de Análisis",
    margen,
    y
);

y += 6;


// Obtener los dos análisis
const analisis1 =
    deposito.analisis1 || {};

const analisis2 =
    deposito.analisis2 || {};


// Encabezados
const anchoParametro = 75;
const anchoAnalisis = 55;

pdf.setFontSize(8);

pdf.setFont(
    "helvetica",
    "bold"
);


// Cabecera de la tabla

pdf.setFillColor(
    220,
    239,
    220
);

pdf.rect(
    margen,
    y,
    anchoParametro,
    7,
    "FD"
);

pdf.rect(
    margen + anchoParametro,
    y,
    anchoAnalisis,
    7,
    "FD"
);

pdf.rect(
    margen + anchoParametro + anchoAnalisis,
    y,
    anchoAnalisis,
    7,
    "FD"
);

pdf.setFont(
    "helvetica",
    "bold"
);

pdf.text(
    "Parámetros",
    margen + 2,
    y + 4.7
);

pdf.text(
    "Análisis 1 (Antes FM)",
    margen + anchoParametro + 2,
    y + 4.7
);

pdf.text(
    "Análisis 2 (Después FM)",
    margen + anchoParametro + anchoAnalisis + 2,
    y + 4.7
);

y += 7;


// Fechas

/* COLOR ROJO CLARO */
pdf.setFillColor(
    242,
       204,
    204
);

pdf.rect(
    margen,
    y,
    anchoParametro,
    7,
    "FD"
);

pdf.rect(
    margen + anchoParametro,
    y,
    anchoAnalisis,
    7,
    "FD"
);

pdf.rect(
    margen + anchoParametro + anchoAnalisis,
    y,
    anchoAnalisis,
    7,
    "FD"
);

pdf.setFont(
    "helvetica",
    "bold"
);

pdf.text(
    "Fecha",
    margen + 2,
    y + 4.7
);

pdf.setFont(
    "helvetica",
    "normal"
);

pdf.text(
    analisis1.fecha
        ? analisis1.fecha.split("-").reverse().join("/")
        : "",
    margen + anchoParametro + 2,
    y + 4.7
);

pdf.text(
    analisis2.fecha
        ? analisis2.fecha.split("-").reverse().join("/")
        : "",
    margen + anchoParametro + anchoAnalisis + 2,
    y + 4.7
);

y += 7;


// Parámetros

const campos = [
    [
        "Glucosa + Fructosa (g/L)",
        analisis1.glucosa,
        analisis2.glucosa
    ],
    [
        "Azúcares Reductores (g/L)",
        analisis1.reductores,
        analisis2.reductores
    ],
    [
        "Grado Alcohólico (% Vol)",
        analisis1.alcohol,
        analisis2.alcohol
    ],
    [
        "pH (Ud.)",
        analisis1.ph,
        analisis2.ph
    ],
    [
        "Acidez Total (g/L Tartárico)",
        analisis1.acidez,
        analisis2.acidez
    ],
    [
        "Ácido Acético (g/L Acético)",
        analisis1.acetico,
        analisis2.acetico
    ],
    [
        "Ácido Málico (g/L)",
        analisis1.malico,
        analisis2.malico
    ],

    [
    "Sulfuroso Libre (mg/L)",
    analisis1.sulfurosoLibre,
    analisis2.sulfurosoLibre
    ]
];


campos.forEach(
    (campo) => {

        pdf.rect(
            margen,
            y,
            anchoParametro,
            7
        );

        pdf.rect(
            margen + anchoParametro,
            y,
            anchoAnalisis,
            7
        );

        pdf.rect(
            margen + anchoParametro + anchoAnalisis,
            y,
            anchoAnalisis,
            7
        );


        pdf.setFont(
            "helvetica",
            "bold"
        );

        pdf.text(
            campo[0],
            margen + 2,
            y + 4.7
        );


        pdf.setFont(
            "helvetica",
            "normal"
        );

        pdf.text(
            String(
                campo[1] || ""
            ),
            margen + anchoParametro + 2,
            y + 4.7
        );

        pdf.text(
            String(
                campo[2] || ""
            ),
            margen + anchoParametro + anchoAnalisis + 2,
            y + 4.7
        );


  
        y += 7;
    }
);


// =============================================
// COMENTARIO DEL ANÁLISIS
// =============================================

const comentarioAnalisis =
    (deposito.comentarioAnalisis || "").trim();

if (comentarioAnalisis) {

    // Espacio debajo de la tabla
    y += 5;

    pdf.setFont(
        "helvetica",
        "bold"
    );

    pdf.setFontSize(9);

    pdf.text(
        "Comentario:",
        margen,
        y
    );

    y += 5;

    pdf.setFont(
        "helvetica",
        "normal"
    );

    pdf.setFontSize(9);

    // Ajustar el texto al ancho disponible
    const lineasComentario =
        pdf.splitTextToSize(
            comentarioAnalisis,
            anchoParametro + anchoAnalisis * 2
        );

    // Comprobar si queda espacio en la página
    const alturaComentario =
        lineasComentario.length * 4.5;

    if (
        y + alturaComentario >
        pdf.internal.pageSize.getHeight() - margen
    ) {
        pdf.addPage();
        y = margen;
    }

    pdf.text(
        lineasComentario,
        margen,
        y
    );

    y += alturaComentario + 3;
}

    }


    /* ---------------------------------------------
           EXPORTAR JSON
        --------------------------------------------- */

        function exportarJSON() {

            const copia = {
                version: 1,
                fecha: new Date().toISOString(),
                depositos: depositos,
                movimientos: movimientos
            };

            const contenido =
                JSON.stringify(
                    copia,
                    null,
                    2
                );

            const blob =
                new Blob(
                    [contenido],
                    {
                        type: "application/json"
                    }
                );

            const enlace =
                document.createElement("a");

            enlace.href =
                URL.createObjectURL(blob);

            enlace.download =
                "Copia_Seguridad_Depositos.json";

            document.body.appendChild(
                enlace
            );

            enlace.click();

            document.body.removeChild(
                enlace
            );

            URL.revokeObjectURL(
                enlace.href
            );
        }


        /* ---------------------------------------------
           IMPORTAR JSON
        --------------------------------------------- */

        function importarJSON(evento) {

            const archivo =
                evento.target.files[0];

            if (!archivo) {
                return;
            }

            const lector =
                new FileReader();

            lector.onload =
                function () {

                    try {

                        const copia =
                            JSON.parse(
                                lector.result
                            );

                        if (
                            !copia ||
                            !Array.isArray(
                                copia.depositos
                            ) ||
                            typeof copia.movimientos !==
                                "object"
                        ) {

                            throw new Error(
                                "El archivo no tiene un formato de copia de seguridad válido."
                            );
                        }

                        const confirmar =
                            confirm(
                                "Se va a restaurar la copia de seguridad.\n\n" +
                                `Depósitos: ${copia.depositos.length}\n\n` +
                                "Los datos actuales del programa serán sustituidos.\n\n" +
                                "¿Quieres continuar?"
                            );

                        if (!confirmar) {
                            evento.target.value =
                                "";
                            return;
                        }

                        depositos =
                            copia.depositos;

                        movimientos =
                            copia.movimientos;

                        guardar();

                        renderizarDepositos();

                        renderizarMovimientos();

                        alert(
                            "Copia de seguridad restaurada correctamente."
                        );

                    }
                    catch (error) {

                        console.error(
                            "Error importando JSON:",
                            error
                        );

                        alert(
                            "No se pudo importar la copia de seguridad.\n\n" +
                            error.message
                        );
                    }

                    evento.target.value =
                        "";
                };


            lector.onerror =
                function () {

                    alert(
                        "No se pudo leer el archivo JSON."
                    );

                    evento.target.value =
                        "";
                };


            lector.readAsText(
                archivo,
                "UTF-8"
            );
        }


/* =====================================================
   MEZCLAS
===================================================== */

let resultadoMezclaActual = null;

const STORAGE_MEZCLAS = "bodega_mezclas_v1";


/* CAMPOS DEL ANÁLISIS 2 */

const CAMPOS_ANALISIS_MEZCLA = [
    { clave: "glucosa", titulo: "Glucosa + Fructosa" },
    { clave: "reductores", titulo: "Azúcares reductores" },
    { clave: "alcohol", titulo: "Grado alcohólico" },
    { clave: "ph", titulo: "pH" },
    { clave: "acidez", titulo: "Acidez total" },
    { clave: "acetico", titulo: "Ácido acético" },
    { clave: "malico", titulo: "Ácido málico" }
];


/* PROCEDENCIAS DISPONIBLES */

function obtenerProcedenciasMezcla() {

    const lista = [];

    // Añadir todos los depósitos existentes
    depositos.forEach(deposito => {

        const nombre = String(deposito.nombre || "").trim();

        if (nombre && !lista.includes(nombre)) {
            lista.push(nombre);
        }

    });

    // Añadir procedencias especiales
    [
        "Auxiliar 1",
        "Auxiliar 2",
        "H1",
        "H2",
        "Barricas"
    ].forEach(nombre => {

        if (!lista.includes(nombre)) {
            lista.push(nombre);
        }

    });

    return lista;
}


/* BUSCAR DEPÓSITO POR NOMBRE */

function buscarDepositoMezcla(nombre) {

    const nombreBuscado = String(nombre || "")
        .trim()
        .toLowerCase();

    if (!nombreBuscado || nombreBuscado === "barricas") {
        return null;
    }

    return depositos.find(deposito => {

        return String(deposito.nombre || "")
            .trim()
            .toLowerCase() === nombreBuscado;

    }) || null;
}


/* =========================================
   GUARDAR MEZCLAS
========================================= */

function guardarEstadoMezcla() {

    const estado = {
        filas: obtenerDatosFilasMezcla(),
        destino: $("mezclaDestino").value,
        resultado: resultadoMezclaActual
    };

    try {

        localStorage.setItem(
            STORAGE_MEZCLAS,
            JSON.stringify(estado)
        );

    } catch (error) {

        console.error("Error guardando mezclas:", error);

    }

}


/* =========================================
   RECUPERAR MEZCLAS
========================================= */

function recuperarEstadoMezcla() {

    let estado;

    try {

        estado = JSON.parse(
            localStorage.getItem(STORAGE_MEZCLAS)
        );

    } catch (error) {

        console.error("Error recuperando mezclas:", error);

        return;

    }

    if (!estado || !Array.isArray(estado.filas)) {
        return;
    }

    const tbody = $("mezclaBody");

    // Borrar la fila inicial que crea la aplicación
    tbody.innerHTML = "";

    // Recuperar todas las filas guardadas
    estado.filas.forEach(datos => {

        const fila = crearFilaMezcla();

        fila.querySelectorAll("[data-mezcla-campo]")
            .forEach(input => {

                const clave = input.dataset.mezclaCampo;

                if (
                    datos[clave] !== undefined &&
                    datos[clave] !== null
                ) {

                    input.value = datos[clave];

                }

            });

    });

    // Si no había ninguna fila guardada,
    // crear una fila vacía
    if (!estado.filas.length) {
        crearFilaMezcla();
    }

    // Recuperar el destino
    $("mezclaDestino").value =
        estado.destino || "";

    // Recuperar el resultado calculado
    resultadoMezclaActual =
        estado.resultado || null;

    actualizarTotalLitrosMezcla();

    // Mostrar el resultado guardado
    if (resultadoMezclaActual) {

        mostrarResultadoMezcla(
            resultadoMezclaActual
        );

    }

}



/* CREAR UNA FILA */

function crearFilaMezcla() {

    const procedencias = obtenerProcedenciasMezcla();

    const opciones = crearOpciones(procedencias, "");

    const fila = document.createElement("tr");

    fila.innerHTML = `
        <td>
            <select data-mezcla-campo="procedencia">
                ${opciones}
            </select>
        </td>

        <td>
            <input type="number"
                min="0"
                step="any"
                data-mezcla-campo="litros">
        </td>

        <td>
            <input type="number"
                step="1"
                data-mezcla-campo="anada">
        </td>

        <td><input type="number" step="any" data-mezcla-campo="glucosa"></td>
        <td><input type="number" step="any" data-mezcla-campo="reductores"></td>
        <td><input type="number" step="any" data-mezcla-campo="alcohol"></td>
        <td><input type="number" step="any" data-mezcla-campo="ph"></td>
        <td><input type="number" step="any" data-mezcla-campo="acidez"></td>
        <td><input type="number" step="any" data-mezcla-campo="acetico"></td>
        <td><input type="number" step="any" data-mezcla-campo="malico"></td>

        <td>
            <input type="text"
                data-mezcla-campo="caracteristicas">
        </td>

        <td>
            <button type="button"
                class="delete-row"
                data-mezcla-eliminar
                title="Eliminar fila">
                ×
            </button>
        </td>
    `;

    $("mezclaBody").appendChild(fila);

    return fila;
}


/* INICIAR PÁGINA */

function iniciarMezclas() {

    crearFilaMezcla();

    $("mezclaAnadirFila").addEventListener(
        "click",
        () => {
            crearFilaMezcla();
            actualizarTotalLitrosMezcla();
            resultadoMezclaActual = null;

            guardarEstadoMezcla();
        }
    );

    $("mezclaBody").addEventListener(
        "click",
        evento => {

            const boton = evento.target.closest(
                "[data-mezcla-eliminar]"
            );

            if (!boton) return;

            boton.closest("tr").remove();

            actualizarTotalLitrosMezcla();

            resultadoMezclaActual = null;

            guardarEstadoMezcla();
        }
    );

    $("mezclaBody").addEventListener(
        "change",
        evento => {

            const elemento = evento.target;

            if (
                elemento.dataset.mezclaCampo === "procedencia"
            ) {

                cargarAnalisisProcedenciaMezcla(
                    elemento.closest("tr"),
                    elemento.value
                );

            }

            resultadoMezclaActual = null;

            guardarEstadoMezcla();
        }
    );

    $("mezclaBody").addEventListener(
        "input",
        evento => {

            if (
                evento.target.dataset.mezclaCampo === "litros"
            ) {
                actualizarTotalLitrosMezcla();
            }

            resultadoMezclaActual = null;

            guardarEstadoMezcla();
        }
    );

    $("mezclaCalcular").addEventListener(
        "click",
        calcularMezcla
    );

    $("mezclaTransferir").addEventListener(
        "click",
        transferirMezcla
    );

    $("mezclaPDF").addEventListener(
    "click",
    exportarMezclaPDF
);

    $("mezclaDestino").addEventListener(
    "input",
    guardarEstadoMezcla
);

    actualizarTotalLitrosMezcla();

    recuperarEstadoMezcla();
}


/* CARGAR ANÁLISIS DE LA PROCEDENCIA */

function cargarAnalisisProcedenciaMezcla(fila, procedencia) {

    const deposito = buscarDepositoMezcla(procedencia);

    CAMPOS_ANALISIS_MEZCLA.forEach(campo => {

        const input = fila.querySelector(
            `[data-mezcla-campo="${campo.clave}"]`
        );

        if (!input) return;

        if (!deposito || !deposito.analisis2) {

            input.value = "";

            return;
        }

       const valor = deposito.analisis2[campo.clave];

input.value =
    valor !== undefined && valor !== null
        ? String(valor).trim().replace(",", ".")
        : "";

    });

}


/* CONVERTIR NÚMEROS */

function convertirNumeroMezcla(valor) {

    if (
        valor === null ||
        valor === undefined ||
        String(valor).trim() === ""
    ) {
        return null;
    }

    const numero = Number(
        String(valor)
            .trim()
            .replace(",", ".")
    );

    return Number.isFinite(numero)
        ? numero
        : null;
}


/* FORMATO DE NÚMEROS */

function formatoMezcla(valor, decimales = 2) {

    if (valor === null || !Number.isFinite(valor)) {
        return "—";
    }

    return valor.toLocaleString("es-ES", {
        maximumFractionDigits: decimales
    });
}


/* TOTAL DE LITROS */

function actualizarTotalLitrosMezcla() {

    let total = 0;

    $("mezclaBody").querySelectorAll("tr").forEach(fila => {

        const input = fila.querySelector(
            '[data-mezcla-campo="litros"]'
        );

        const litros = convertirNumeroMezcla(input.value);

        if (litros !== null && litros > 0) {
            total += litros;
        }

    });

    $("mezclaTotalLitros").textContent =
        formatoMezcla(total, 0) + " L";

}


/* RECOGER FILAS */

function obtenerDatosFilasMezcla() {

    const filas = [];

    $("mezclaBody").querySelectorAll("tr").forEach(fila => {

        const datos = {};

        fila.querySelectorAll("[data-mezcla-campo]").forEach(input => {

            datos[input.dataset.mezclaCampo] = input.value;

        });

        filas.push(datos);

    });

    return filas;
}


/* CALCULAR MEDIAS PONDERADAS */

function obtenerResultadoCalculoMezcla() {

    const filas = obtenerDatosFilasMezcla();

    const resultado = {
        litros: 0,
        anadas: {},
        analisis: {}
    };

    const acumulados = {};

    CAMPOS_ANALISIS_MEZCLA.forEach(campo => {

        acumulados[campo.clave] = {
            suma: 0,
            litros: 0
        };

    });

    filas.forEach(fila => {

        const litros = convertirNumeroMezcla(fila.litros);

        if (litros === null || litros <= 0) return;

        resultado.litros += litros;

        const anada =
            String(fila.anada || "").trim() || "Sin añada";

        resultado.anadas[anada] =
            (resultado.anadas[anada] || 0) + litros;

        CAMPOS_ANALISIS_MEZCLA.forEach(campo => {

            const valor = convertirNumeroMezcla(
                fila[campo.clave]
            );

            if (valor === null || valor < 0) return;

            if (campo.clave === "ph") {

                if (valor <= 0 || valor > 14) return;

                acumulados.ph.suma +=
                    litros * Math.pow(10, -valor);

                acumulados.ph.litros += litros;

            } else {

                acumulados[campo.clave].suma +=
                    valor * litros;

                acumulados[campo.clave].litros += litros;

            }

        });

    });

    CAMPOS_ANALISIS_MEZCLA.forEach(campo => {

        const datos = acumulados[campo.clave];

        if (datos.litros === 0) {

            resultado.analisis[campo.clave] = null;

        } else if (campo.clave === "ph") {

            resultado.analisis.ph =
                -Math.log10(datos.suma / datos.litros);

        } else {

            resultado.analisis[campo.clave] =
                datos.suma / datos.litros;

        }

    });

    return resultado;
}


/* MOSTRAR RESULTADO */

function mostrarResultadoMezcla(resultado) {

    let html = `
        <h3>Resultado de la Mezcla</h3>

        <p>
            <strong>Litros Totales:</strong>
            ${formatoMezcla(resultado.litros, 0)} L
        </p>

        <h4>Litros por Añada</h4>

        <table>
            <thead>
                <tr>
                    <th>Añada</th>
                    <th>Litros</th>
                </tr>
            </thead>
            <tbody>
    `;

    Object.entries(resultado.anadas).forEach(
        ([anada, litros]) => {

            html += `
                <tr>
                    <td>${escapar(anada)}</td>
                    <td>${formatoMezcla(litros, 0)} L</td>
                </tr>
            `;

        }
    );

    html += `
            </tbody>
        </table>

        <h4>Análisis Calculado</h4>

        <table>
            <thead>
                <tr>
                    <th>Parámetro</th>
                    <th>Resultado</th>
                </tr>
            </thead>
            <tbody>
    `;

    CAMPOS_ANALISIS_MEZCLA.forEach(campo => {

        html += `
            <tr>
                <td>${campo.titulo}</td>
                <td>
                    <strong>
                        ${formatoMezcla(
                            resultado.analisis[campo.clave]
                        )}
                    </strong>
                </td>
            </tr>
        `;

    });

    html += `
            </tbody>
        </table>
    `;

    $("mezclaResultado").innerHTML = html;

}


/* BOTÓN CALCULAR */

function calcularMezcla() {

    const resultado = obtenerResultadoCalculoMezcla();

    if (resultado.litros <= 0) {

        alert("Introduce litros en al menos una fila.");

        return;
    }

    resultadoMezclaActual = resultado;

    mostrarResultadoMezcla(resultado);

    guardarEstadoMezcla();

}


/* TRANSFERIR AL DEPÓSITO DE DESTINO */

function transferirMezcla() {

    const nombreDestino = $("mezclaDestino").value.trim();

    if (!nombreDestino) {

        alert("Escribe el depósito de destino.");

        return;
    }

    const destino = buscarDepositoMezcla(nombreDestino);

    if (!destino) {

        alert(
            "No existe un depósito con ese nombre. " +
            "Comprueba el número o el nombre."
        );

        return;
    }

    const resultado = obtenerResultadoCalculoMezcla();

    if (resultado.litros <= 0) {

        alert("No hay litros válidos para transferir.");

        return;
    }

    const valoresValidos = CAMPOS_ANALISIS_MEZCLA.filter(
        campo => resultado.analisis[campo.clave] !== null
    );

    if (!valoresValidos.length) {

        alert("No hay ningún valor de análisis válido para transferir.");

        return;
    }

    const confirmar = confirm(
        `Se transferirán los resultados de la mezcla al depósito ${destino.nombre}.\n\n` +
        `Litros de la mezcla: ${formatoMezcla(resultado.litros, 0)} L\n\n` +
        "Solo se modificarán los valores calculados del análisis 2.\n" +
        "Los valores que no se hayan podido calcular se conservarán.\n\n" +
        "¿Quieres continuar?"
    );

    if (!confirmar) return;

    if (!destino.analisis2) {

        destino.analisis2 = {
            fecha: "",
            glucosa: "",
            reductores: "",
            alcohol: "",
            ph: "",
            acidez: "",
            acetico: "",
            malico: "",
            sulfurosoLibre: ""
        };

    }

    valoresValidos.forEach(campo => {

        destino.analisis2[campo.clave] =
            String(
                Number(
                    resultado.analisis[campo.clave].toFixed(2)
                )
            );

    });

    guardar();

    resultadoMezclaActual = resultado;

    mostrarResultadoMezcla(resultado);

    guardarEstadoMezcla();

    alert(
        `Análisis 2 actualizado correctamente en el depósito ${destino.nombre}.`
    );

}


/* =========================================
   EXPORTAR MEZCLA A PDF
========================================= */

function exportarMezclaPDF() {

    if (!window.jspdf || !window.jspdf.jsPDF) {

        alert("No se ha podido cargar la librería PDF.");

        return;

    }

    const { jsPDF } = window.jspdf;

    // A4 horizontal
    const pdf = new jsPDF("landscape", "mm", "a4");

    const ancho = pdf.internal.pageSize.getWidth();
    const alto = pdf.internal.pageSize.getHeight();

    const margen = 7;

    const filas = obtenerDatosFilasMezcla();

    const resultado = obtenerResultadoCalculoMezcla();

    if (resultado.litros <= 0) {

        alert("Introduce litros antes de exportar.");

        return;

    }

    const fecha = new Date().toLocaleDateString("es-ES");

    /* =====================================
       CABECERA
    ===================================== */

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);

    pdf.text("INFORME DE MEZCLA", margen, 10);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);

    pdf.text(
        "Fecha: " + fecha,
        ancho - margen,
        10,
        { align: "right" }
    );

    pdf.text(
        "Litros Totales: " +
        formatoMezcla(resultado.litros, 2) + " L",
        margen,
        16
    );

    pdf.text(
        "Destino: " +
        ($("mezclaDestino").value || "Sin especificar"),
        margen + 65,
        16
    );

    /* =====================================
       TABLA DE MEZCLA
    ===================================== */

    const titulos = [
        "Procedencia",
        "Litros",
        "Añada",
        "Glucosa",
        "Reductores",
        "Alcohol",
        "pH",
        "Acidez",
        "Acético",
        "Málico",
        "Características"
    ];

    const valores = filas.map(fila => [
        fila.procedencia || "",
        fila.litros || "",
        fila.anada || "",
        fila.glucosa || "",
        fila.reductores || "",
        fila.alcohol || "",
        fila.ph || "",
        fila.acidez || "",
        fila.acetico || "",
        fila.malico || "",
        fila.caracteristicas || ""
    ]);

    const anchoTabla = ancho - margen * 2;

    const proporciones = [
        1.0, 0.65, 0.65, 0.9, 0.9,
        0.8, 0.6, 0.8, 0.8, 0.8, 2.0
    ];

    const sumaProporciones =
        proporciones.reduce((a, b) => a + b, 0);

    const anchos = proporciones.map(
        p => anchoTabla * p / sumaProporciones
    );

    let x = margen;
    let y = 20;

    const altoCabecera = 8;

    // Cabecera de tabla
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(5.5);

    titulos.forEach((titulo, i) => {

        pdf.setFillColor(220, 232, 242);

        pdf.rect(
            x,
            y,
            anchos[i],
            altoCabecera,
            "FD"
        );

        const textos = pdf.splitTextToSize(
            titulo,
            anchos[i] - 1
        );

        pdf.text(
            textos,
            x + 0.5,
            y + 3
        );

        x += anchos[i];

    });

    y += altoCabecera;

    /* =====================================
       FILAS
    ===================================== */

    const espacioResultados = 43;

    const espacioDisponible =
        alto - y - margen - espacioResultados;

    const altoFila = Math.max(
        3,
        Math.min(
            7,
            espacioDisponible / Math.max(valores.length, 1)
        )
    );

    const tamanoTexto = Math.max(
        4,
        Math.min(
            6,
            altoFila * 0.75
        )
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(tamanoTexto);

    valores.forEach(fila => {

        x = margen;

        fila.forEach((valor, i) => {

            pdf.rect(
                x,
                y,
                anchos[i],
                altoFila
            );

            const texto = String(valor);

            const textoAjustado =
                pdf.splitTextToSize(
                    texto,
                    anchos[i] - 1
                );

            pdf.text(
                textoAjustado.slice(0, 2),
                x + 0.5,
                y + Math.max(1.5, altoFila * 0.35)
            );

            x += anchos[i];

        });

        y += altoFila;

    });

    
/* =====================================
   RESULTADOS
===================================== */

y += 8;

pdf.setFont("helvetica", "bold");
pdf.setFontSize(10);

pdf.text("RESULTADOS DE LA MEZCLA", margen, y);

y += 5;

// -------------------------------------
// TABLA LITROS POR AÑADA
// -------------------------------------

pdf.setFontSize(7);

pdf.setFont("helvetica", "bold");

pdf.setFillColor(220, 232, 242);

pdf.rect(margen, y, 35, 6, "FD");
pdf.rect(margen + 35, y, 35, 6, "FD");

pdf.text("Añada", margen + 2, y + 4);
pdf.text("Litros", margen + 37, y + 4);

y += 6;

pdf.setFont("helvetica", "normal");

Object.entries(resultado.anadas).forEach(
    ([anada, litros]) => {

        pdf.rect(margen, y, 35, 6);
        pdf.rect(margen + 35, y, 35, 6);

        pdf.text(
            String(anada),
            margen + 2,
            y + 4
        );

        pdf.text(
            formatoMezcla(litros, 2) + " L",
            margen + 37,
            y + 4
        );

        y += 6;

    }
);

// -------------------------------------
// TABLA DE ANÁLISIS
// -------------------------------------

const xAnalisis = margen;
let yAnalisis = y + 8;

pdf.setFont("helvetica", "bold");
pdf.setFontSize(10);
pdf.text("ANÁLISIS CALCULADO", xAnalisis, yAnalisis);

yAnalisis += 5;

const anchoParametro = 65;
const anchoResultado = 35;
const altoAnalisis = 7;

pdf.setFontSize(7);

pdf.setFillColor(220, 232, 242);

pdf.rect(
    xAnalisis,
    yAnalisis,
    anchoParametro,
    altoAnalisis,
    "FD"
);

pdf.rect(
    xAnalisis + anchoParametro,
    yAnalisis,
    anchoResultado,
    altoAnalisis,
    "FD"
);

pdf.setFont("helvetica", "bold");

pdf.text(
    "Parámetro",
    xAnalisis + 2,
    yAnalisis + 4.5
);

pdf.text(
    "Resultado",
    xAnalisis + anchoParametro + 2,
    yAnalisis + 4.5
);

yAnalisis += altoAnalisis;

pdf.setFont("helvetica", "normal");

CAMPOS_ANALISIS_MEZCLA.forEach(campo => {

    pdf.rect(
        xAnalisis,
        yAnalisis,
        anchoParametro,
        altoAnalisis
    );

    pdf.rect(
        xAnalisis + anchoParametro,
        yAnalisis,
        anchoResultado,
        altoAnalisis
    );

    pdf.text(
        campo.titulo,
        xAnalisis + 2,
        yAnalisis + 4.5
    );

    pdf.text(
        formatoMezcla(
            resultado.analisis[campo.clave],
            2
        ),
        xAnalisis + anchoParametro + 2,
        yAnalisis + 4.5
    );

    yAnalisis += altoAnalisis;

});


    /* =====================================
       NOMBRE DEL ARCHIVO
    ===================================== */

    const nombreArchivo =
        "Mezcla_" +
        fecha.replace(/\//g, "-") +
        ".pdf";

    pdf.save(nombreArchivo);

}




    /* =====================================================
       INICIALIZACIÓN
    ===================================================== */

    function iniciar() {

        cargar();


        renderizarDepositos();


        renderizarMovimientos();


        configurarNavegacion();

        iniciarMezclas();


        /* ---------------------------------------------
           NUEVO DEPÓSITO
        --------------------------------------------- */

        $("nuevo").addEventListener(
            "click",
            () => {

                abrirModal();

            }
        );


        /* ---------------------------------------------
           CERRAR MODAL
        --------------------------------------------- */

        $("cerrar").addEventListener(
            "click",
            cerrarModal
        );


        $("cancelar").addEventListener(
            "click",
            cerrarModal
        );


        document
            .querySelector(".modal-background")
            .addEventListener(
                "click",
                cerrarModal
            );


        /* ---------------------------------------------
           FORMULARIO
        --------------------------------------------- */

        $("form").addEventListener(
            "submit",
            guardarDeposito
        );


        /* ---------------------------------------------
           ACCIONES DEPÓSITOS
        --------------------------------------------- */

        $("depBody").addEventListener(
            "click",
            accionesDepositos
        );


        /* ---------------------------------------------
           MOVIMIENTOS
        --------------------------------------------- */

        $("movBody").addEventListener(
            "click",
            manejarMovimientos
        );


        $("movBody").addEventListener(
            "input",
            manejarMovimientos
        );

        document.addEventListener("input", function (evento) {

    const elemento = evento.target;

    if (!elemento.matches("[data-analisis-comentario]")) {
        return;
    }

    const idDeposito = elemento.dataset.analisisComentario;

    const deposito = depositos.find(
        d => String(d.id) === String(idDeposito)
    );

    if (!deposito) {
        return;
    }

    deposito.comentarioAnalisis = elemento.value;

    guardar();

});


       
$("movBody").addEventListener(
    "change",
    function (evento) {

        manejarMovimientos(evento);

        actualizarTotalesVino();

        actualizarMediasAnalisisAnada();
    }
);

        /* ---------------------------------------------
           BUSCADOR DE DEPÓSITOS
        --------------------------------------------- */

        $("buscarDepositoMovimientos").addEventListener(
            "input",
            buscarDepositoMovimientos
        );


        $("resultadosBusquedaDepositos").addEventListener(
            "click",
            function (evento) {

                const boton =
                    evento.target.closest(
                        "[data-ir-deposito]"
                    );

                if (!boton) {
                    return;
                }

                const idDeposito =
                    boton.dataset.irDeposito;

                irADepositoMovimientos(
                    idDeposito
                );

                $("buscarDepositoMovimientos").value = "";

                $("resultadosBusquedaDepositos").innerHTML = "";
            }
        );


        /* ---------------------------------------------
           EXPORTAR PDF
        --------------------------------------------- */

        $("pdf").addEventListener(
            "click",
            exportarPDF
        );

        $("btn-exportar-json").addEventListener(
    "click",
    exportarJSON
);

$("btn-importar-json").addEventListener(
    "click",
    function () {
        $("input-importar-json").click();
    }
);

$("input-importar-json").addEventListener(
    "change",
    importarJSON
);

    }


    /* =====================================================
       ARRANQUE
    ===================================================== */

    if (
        document.readyState ===
        "loading"
    ) {

        document.addEventListener(
            "DOMContentLoaded",
            iniciar
        );

    }

    else {

        iniciar();

    }


})();

        