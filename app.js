/**
 * Claves de almacenamiento y constantes de reglas de negocio para BrandSpark.
 */
const CLAVE_ALMACENAMIENTO_FAVORITOS = 'brandspark_historial_favoritos_v1';
const LONGITUD_MINIMA_LETRAS = 3;
const CANTIDAD_NOMBRES_GENERADOS = 3;
const MAXIMO_INTENTOS_GENERACION = 15;

/**
 * Estado centralizado de la aplicación BrandSpark en memoria y sincronizado con localStorage.
 */
const estadoAplicacion = {
    catalogoSectores: [],
    historialFavoritos: []
};

const CONECTORES_COMUNES = new Set([
    'de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'con', 'para', 'por', 'un', 'una'
]);

/**
 * Inicializa el sistema al cargar el DOM, enlazando formulario, chips de ejemplo y datos iniciales.
 */
async function inicializarAplicacion() {
    const formularioBranding = document.getElementById('formulario-branding');
    if (!formularioBranding) {
        return;
    }

    formularioBranding.addEventListener('submit', manejarEnvioFormulario);
    enlazarChipsInspiracion();
    await cargarDatosIniciales();
}

/**
 * Conecta los botones de inspiración rápida para rellenar sector y palabras clave con un clic.
 */
function enlazarChipsInspiracion() {
    const listaChips = document.querySelectorAll('.chip-ejemplo');
    const selectorSector = document.getElementById('selector-sector');
    const entradaPalabrasClave = document.getElementById('entrada-palabras-clave');

    if (!selectorSector || !entradaPalabrasClave) {
        return;
    }

    listaChips.forEach((chipActual) => {
        chipActual.addEventListener('click', () => {
            const sectorObjetivo = chipActual.dataset.sector || '';
            const palabraEjemplo = chipActual.dataset.palabra || '';

            const opcionDisponible = Array.from(selectorSector.options).some(
                (opcion) => opcion.value === sectorObjetivo
            );
            if (opcionDisponible) {
                selectorSector.value = sectorObjetivo;
            }

            entradaPalabrasClave.value = palabraEjemplo;
            entradaPalabrasClave.focus();
            ocultarMensajeEstado();
        });
    });
}

/**
 * Verifica que un registro de sector en data.json contenga todas las listas requeridas no vacías.
 */
function esSectorComercialValido(sector) {
    if (!sector || typeof sector !== 'object') {
        return false;
    }

    const tieneIdentidad =
        typeof sector.id === 'string' && sector.id.trim().length > 0 &&
        typeof sector.nombre === 'string' && sector.nombre.trim().length > 0;

    const listasRequeridas = [
        'prefijos',
        'sufijos',
        'terminacionesVocal',
        'terminacionesConsonante',
        'plantillasEslogan'
    ];

    const listasValidas = listasRequeridas.every(
        (campo) =>
            Array.isArray(sector[campo]) &&
            sector[campo].length > 0 &&
            sector[campo].every((elemento) => typeof elemento === 'string' && elemento.trim().length > 0)
    );

    return tieneIdentidad && listasValidas;
}

/**
 * Comprueba que un elemento del historial de favoritos tenga la estructura esperada.
 */
function esFavoritoValido(registroFavorito) {
    return (
        Boolean(registroFavorito) &&
        typeof registroFavorito === 'object' &&
        typeof registroFavorito.id === 'string' &&
        typeof registroFavorito.tipo === 'string' &&
        typeof registroFavorito.texto === 'string' &&
        typeof registroFavorito.sector === 'string' &&
        registroFavorito.texto.trim().length > 0
    );
}

/**
 * Recupera los favoritos guardados en localStorage con respaldo seguro ante fallos o datos corruptos.
 */
function cargarFavoritosDesdeAlmacenamiento(favoritosIniciales) {
    try {
        const valorAlmacenado = window.localStorage.getItem(CLAVE_ALMACENAMIENTO_FAVORITOS);
        if (valorAlmacenado === null) {
            guardarFavoritosEnAlmacenamiento(favoritosIniciales);
            return [...favoritosIniciales];
        }

        const favoritosParseados = JSON.parse(valorAlmacenado);
        if (!Array.isArray(favoritosParseados)) {
            throw new Error('Formato inválido en localStorage.');
        }

        return favoritosParseados.filter(esFavoritoValido);
    } catch (errorAlmacenamiento) {
        console.warn('No se pudo leer localStorage, usando favoritos iniciales:', errorAlmacenamiento);
        return [...favoritosIniciales];
    }
}

/**
 * Guarda el historial de favoritos en localStorage protegiendo la app ante bloqueos o límite de cuota.
 */
function guardarFavoritosEnAlmacenamiento(listaFavoritos) {
    try {
        window.localStorage.setItem(CLAVE_ALMACENAMIENTO_FAVORITOS, JSON.stringify(listaFavoritos));
    } catch (errorGuardado) {
        console.warn('No se pudo persistir en localStorage:', errorGuardado);
    }
}

/**
 * Obtiene los sectores comerciales y favoritos iniciales desde data.json con control de errores.
 */
async function cargarDatosIniciales() {
    const botonGenerar = document.getElementById('boton-generar');

    try {
        const respuestaHttp = await fetch('data.json');
        if (!respuestaHttp.ok) {
            throw new Error(`Error HTTP ${respuestaHttp.status} al leer data.json`);
        }

        const datosCatalogo = await respuestaHttp.json();
        if (
            !datosCatalogo ||
            !Array.isArray(datosCatalogo.sectoresComerciales) ||
            !Array.isArray(datosCatalogo.historialFavoritos)
        ) {
            throw new Error('El archivo data.json no contiene la estructura esperada.');
        }

        const sectoresValidados = datosCatalogo.sectoresComerciales.filter(esSectorComercialValido);
        if (sectoresValidados.length === 0) {
            throw new Error('No hay sectores comerciales válidos disponibles en data.json.');
        }

        const favoritosIniciales = datosCatalogo.historialFavoritos.filter(esFavoritoValido);

        estadoAplicacion.catalogoSectores = sectoresValidados;
        estadoAplicacion.historialFavoritos = cargarFavoritosDesdeAlmacenamiento(favoritosIniciales);

        poblarSelectorSectores(estadoAplicacion.catalogoSectores);
        renderizarHistorialFavoritos();
    } catch (errorCarga) {
        console.error('Fallo al inicializar BrandSpark:', errorCarga);
        if (botonGenerar) {
            botonGenerar.disabled = true;
        }
        mostrarMensajeEstado(
            'No se pudo cargar data.json. Abre el proyecto con la extensión Live Server en VS Code.',
            'error'
        );
    }
}

/**
 * Rellena el selector de sectores comerciales a partir del catálogo cargado.
 */
function poblarSelectorSectores(listaSectores) {
    const selectorSector = document.getElementById('selector-sector');
    if (!selectorSector) {
        return;
    }

    selectorSector.textContent = '';

    const opcionInicial = document.createElement('option');
    opcionInicial.value = '';
    opcionInicial.textContent = '-- Selecciona un sector comercial --';
    selectorSector.appendChild(opcionInicial);

    listaSectores.forEach((sectorComercial) => {
        const opcionSector = document.createElement('option');
        opcionSector.value = sectorComercial.id;
        opcionSector.textContent = sectorComercial.nombre;
        selectorSector.appendChild(opcionSector);
    });
}

/**
 * Valida las reglas de negocio: sector válido, campo no vacío, sin números y mínimo 3 letras.
 */
function validarEntradaBranding(sectorSeleccionadoId, textoPalabrasClave) {
    if (!sectorSeleccionadoId) {
        return {
            esValido: false,
            mensajeError: 'Debes seleccionar un sector comercial antes de generar propuestas.'
        };
    }

    const textoLimpio = typeof textoPalabrasClave === 'string' ? textoPalabrasClave.trim() : '';
    if (textoLimpio.length === 0) {
        return {
            esValido: false,
            mensajeError: 'El campo de palabras clave no puede estar vacío ni contener solo espacios.'
        };
    }

    if (/\d/.test(textoLimpio)) {
        return {
            esValido: false,
            mensajeError: 'Las palabras clave no pueden contener números. Ingresa únicamente palabras descriptivas.'
        };
    }

    const letrasValidas = textoLimpio.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '');
    if (letrasValidas.length < LONGITUD_MINIMA_LETRAS) {
        return {
            esValido: false,
            mensajeError: 'Ingresa al menos 3 letras válidas en las palabras clave para obtener resultados coherentes.'
        };
    }

    const sectorExiste = estadoAplicacion.catalogoSectores.some(
        (sectorComercial) => sectorComercial.id === sectorSeleccionadoId
    );
    if (!sectorExiste) {
        return {
            esValido: false,
            mensajeError: 'El sector comercial seleccionado no es válido.'
        };
    }

    return { esValido: true, mensajeError: '' };
}

/**
 * Separa y depura las palabras clave eliminando puntuación, conectores vacíos y duplicados.
 */
function extraerPalabrasClave(textoPalabrasClave) {
    const tokensBrutos = textoPalabrasClave
        .replace(/[,;|/]+/g, ' ')
        .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '')
        .trim()
        .split(/\s+/)
        .filter((token) => token.length > 0);

    const tokensSinConectores = tokensBrutos.filter(
        (token) => !CONECTORES_COMUNES.has(token.toLowerCase())
    );
    const basePalabras = tokensSinConectores.length > 0 ? tokensSinConectores : tokensBrutos;

    const palabrasUnicas = [];
    const registroMinusculas = new Set();

    basePalabras.forEach((palabra) => {
        const claveMinuscula = palabra.toLowerCase();
        if (!registroMinusculas.has(claveMinuscula)) {
            registroMinusculas.add(claveMinuscula);
            palabrasUnicas.push(claveMinuscula.charAt(0).toUpperCase() + claveMinuscula.slice(1));
        }
    });

    return palabrasUnicas;
}

/**
 * Selecciona un elemento al azar de una lista no vacía sin modificar el arreglo original.
 */
function elegirElementoAleatorio(listaOpciones) {
    if (!Array.isArray(listaOpciones) || listaOpciones.length === 0) {
        return '';
    }
    const indiceAleatorio = Math.floor(Math.random() * listaOpciones.length);
    return listaOpciones[indiceAleatorio];
}

/**
 * Extrae una raíz fonética corta y pronunciable de una palabra para crear marcas inventadas.
 */
function extraerRaizFonetica(palabraBase) {
    if (palabraBase.length <= 4) {
        return palabraBase;
    }

    const coincidenciaVocal = palabraBase.slice(1).search(/[aeiouáéíóú]/i);
    if (coincidenciaVocal === -1) {
        return palabraBase.slice(0, 4);
    }

    // Incluye la primera vocal interna y una consonante posterior para sonar natural
    const puntoCorte = Math.min(Math.max(coincidenciaVocal + 3, 3), 5);
    return palabraBase.slice(0, puntoCorte);
}

/**
 * Crea un nombre original fusionando la raíz de una palabra clave con terminaciones del sector.
 */
function crearNombreInventado(palabrasClave, sectorComercial) {
    const palabraBase = elegirElementoAleatorio(palabrasClave);
    const raizFonetica = extraerRaizFonetica(palabraBase);
    const terminaEnVocal = /[aeiouáéíóú]$/i.test(raizFonetica);

    const terminacion = terminaEnVocal
        ? elegirElementoAleatorio(sectorComercial.terminacionesConsonante)
        : elegirElementoAleatorio(sectorComercial.terminacionesVocal);

    // Evita doble vocal acentuada al unir raíz y terminación
    const raizSinAcentoFinal = raizFonetica.replace(/[áéíóú]$/i, (vocal) => {
        const mapaVocales = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
        return mapaVocales[vocal.toLowerCase()] || vocal;
    });

    return `${raizSinAcentoFinal}${terminacion}`;
}

/**
 * Construye hasta 3 nombres comerciales únicos usando estrategias distintas con reintento controlado.
 */
function generarNombresOriginales(palabrasClave, sectorComercial) {
    const primeraPalabra = palabrasClave[0];
    const segundaPalabra = palabrasClave.length > 1 ? palabrasClave[1] : palabrasClave[0];
    const ultimaPalabra = palabrasClave[palabrasClave.length - 1];

    const nombresUnicos = new Set();
    let intentos = 0;

    while (nombresUnicos.size < CANTIDAD_NOMBRES_GENERADOS && intentos < MAXIMO_INTENTOS_GENERACION) {
        const candidatos = [
            crearNombreInventado(palabrasClave, sectorComercial),
            `${elegirElementoAleatorio(sectorComercial.prefijos)} ${segundaPalabra}`,
            palabrasClave.length >= 2
                ? `${primeraPalabra} & ${ultimaPalabra}`
                : `${primeraPalabra} ${elegirElementoAleatorio(sectorComercial.sufijos)}`,
            `${crearNombreInventado([ultimaPalabra], sectorComercial)} ${elegirElementoAleatorio(sectorComercial.sufijos)}`
        ];

        candidatos.forEach((nombreCandidato) => {
            if (nombresUnicos.size < CANTIDAD_NOMBRES_GENERADOS && nombreCandidato.trim().length > 0) {
                nombresUnicos.add(nombreCandidato.trim());
            }
        });

        intentos += 1;
    }

    return Array.from(nombresUnicos);
}

/**
 * Une múltiples palabras clave en una frase natural en español ("a, b y c").
 */
function formatearResumenNatural(palabrasClave) {
    const palabrasMinusculas = palabrasClave.map((palabra) => palabra.toLowerCase());

    if (palabrasMinusculas.length === 1) {
        return palabrasMinusculas[0];
    }
    if (palabrasMinusculas.length === 2) {
        return `${palabrasMinusculas[0]} y ${palabrasMinusculas[1]}`;
    }

    const todasMenosUltima = palabrasMinusculas.slice(0, -1).join(', ');
    const ultima = palabrasMinusculas[palabrasMinusculas.length - 1];
    return `${todasMenosUltima} y ${ultima}`;
}

/**
 * Genera nombres creativos y eslóganes fluidos combinando el sector con las palabras limpias.
 */
function generarPropuestasMarca(sectorComercial, palabrasClave) {
    const propuestasGeneradas = [];

    const nombresOriginales = generarNombresOriginales(palabrasClave, sectorComercial);
    nombresOriginales.forEach((textoNombre) => {
        propuestasGeneradas.push({
            tipo: 'Nombre',
            texto: textoNombre,
            sector: sectorComercial.nombre
        });
    });

    const resumenNatural = formatearResumenNatural(palabrasClave);
    const palabraPrincipal = elegirElementoAleatorio(palabrasClave).toLowerCase();

    sectorComercial.plantillasEslogan.forEach((plantillaEslogan) => {
        const esloganFinal = plantillaEslogan
            .replace('{resumen}', resumenNatural)
            .replace('{principal}', palabraPrincipal);

        propuestasGeneradas.push({
            tipo: 'Eslogan',
            texto: esloganFinal,
            sector: sectorComercial.nombre
        });
    });

    return propuestasGeneradas;
}

/**
 * Construye la cabecera visual de una tarjeta con su insignia de tipo y etiqueta de sector.
 */
function crearCabeceraTarjeta(propuestaBranding) {
    const cabeceraTarjeta = document.createElement('div');
    cabeceraTarjeta.className = 'cabecera-propuesta';

    const insigniaTipo = document.createElement('span');
    const claseInsignia = propuestaBranding.tipo === 'Nombre' ? 'insignia-nombre' : 'insignia-eslogan';
    insigniaTipo.className = `insignia-tipo ${claseInsignia}`;
    insigniaTipo.textContent = propuestaBranding.tipo;

    const etiquetaSector = document.createElement('span');
    etiquetaSector.className = 'texto-sector';
    etiquetaSector.textContent = propuestaBranding.sector;

    cabeceraTarjeta.appendChild(insigniaTipo);
    cabeceraTarjeta.appendChild(etiquetaSector);

    return cabeceraTarjeta;
}

/**
 * Crea el botón principal de acción según si la tarjeta pertenece a sugerencias o a favoritos.
 */
function crearBotonAccionPrincipal(propuestaBranding, esFavorito) {
    const botonAccion = document.createElement('button');
    botonAccion.type = 'button';

    if (esFavorito) {
        botonAccion.className = 'boton-eliminar';
        botonAccion.textContent = 'Quitar';
        botonAccion.addEventListener('click', () => eliminarPropuestaDeFavoritos(propuestaBranding.id));
    } else {
        botonAccion.className = 'boton-secundario';
        botonAccion.textContent = '★ Guardar';
        botonAccion.addEventListener('click', () => agregarPropuestaAFavoritos(propuestaBranding));
    }

    return botonAccion;
}

/**
 * Construye la barra de acciones de la tarjeta con los botones de copiar y guardar o quitar.
 */
function crearBarraAccionesTarjeta(propuestaBranding, esFavorito) {
    const contenedorAcciones = document.createElement('div');
    contenedorAcciones.className = 'acciones-propuesta';

    const botonCopiar = document.createElement('button');
    botonCopiar.type = 'button';
    botonCopiar.className = 'boton-copiar';
    botonCopiar.textContent = 'Copiar';
    botonCopiar.addEventListener('click', () => copiarTextoPropuesta(propuestaBranding.texto));

    const botonPrincipal = crearBotonAccionPrincipal(propuestaBranding, esFavorito);

    contenedorAcciones.appendChild(botonCopiar);
    contenedorAcciones.appendChild(botonPrincipal);

    return contenedorAcciones;
}

/**
 * Ensambla una tarjeta de propuesta o favorito delegando cada sección a funciones especializadas.
 */
function crearTarjetaPropuesta(propuestaBranding, esFavorito) {
    const tarjetaBranding = document.createElement('article');
    const claseVariante = esFavorito
        ? 'tarjeta-favorito'
        : propuestaBranding.tipo === 'Nombre'
            ? 'tarjeta-nombre'
            : 'tarjeta-eslogan';
    tarjetaBranding.className = `tarjeta-propuesta ${claseVariante}`;

    const parrafoTexto = document.createElement('p');
    parrafoTexto.className = 'texto-propuesta';
    parrafoTexto.textContent = propuestaBranding.texto;

    tarjetaBranding.appendChild(crearCabeceraTarjeta(propuestaBranding));
    tarjetaBranding.appendChild(parrafoTexto);
    tarjetaBranding.appendChild(crearBarraAccionesTarjeta(propuestaBranding, esFavorito));

    return tarjetaBranding;
}

/**
 * Copia el texto de una propuesta al portapapeles con manejo seguro de permisos.
 */
async function copiarTextoPropuesta(textoPropuesta) {
    try {
        if (!navigator.clipboard) {
            throw new Error('Portapapeles no disponible');
        }
        await navigator.clipboard.writeText(textoPropuesta);
        mostrarMensajeEstado(`Copiado al portapapeles: "${textoPropuesta}"`, 'exito');
    } catch (errorCopia) {
        console.warn('No se pudo usar el portapapeles automático:', errorCopia);
        mostrarMensajeEstado('No fue posible copiar automáticamente. Selecciona el texto manualmente.', 'error');
    }
}

/**
 * Renderiza en el DOM las propuestas generadas para la configuración actual.
 */
function renderizarSugerencias(listaPropuestas, nombreSector) {
    const contenedorSugerencias = document.getElementById('contenedor-sugerencias');
    const etiquetaSectorActivo = document.getElementById('etiqueta-sector-activo');
    if (!contenedorSugerencias || !etiquetaSectorActivo) {
        return;
    }

    contenedorSugerencias.textContent = '';
    etiquetaSectorActivo.textContent = `Sector: ${nombreSector}`;

    listaPropuestas.forEach((propuestaBranding) => {
        const tarjeta = crearTarjetaPropuesta(propuestaBranding, false);
        contenedorSugerencias.appendChild(tarjeta);
    });
}

/**
 * Agrega una propuesta a favoritos evitando duplicados exactos y persistiendo en localStorage.
 */
function agregarPropuestaAFavoritos(propuestaSeleccionada) {
    const yaExisteEnFavoritos = estadoAplicacion.historialFavoritos.some(
        (favorito) =>
            favorito.tipo === propuestaSeleccionada.tipo &&
            favorito.texto.toLowerCase() === propuestaSeleccionada.texto.toLowerCase() &&
            favorito.sector.toLowerCase() === propuestaSeleccionada.sector.toLowerCase()
    );

    if (yaExisteEnFavoritos) {
        mostrarMensajeEstado('Esta propuesta ya se encuentra guardada en tu historial de favoritos.', 'error');
        return;
    }

    const nuevoRegistroFavorito = {
        id: `fav-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        tipo: propuestaSeleccionada.tipo,
        texto: propuestaSeleccionada.texto,
        sector: propuestaSeleccionada.sector
    };

    estadoAplicacion.historialFavoritos.unshift(nuevoRegistroFavorito);
    guardarFavoritosEnAlmacenamiento(estadoAplicacion.historialFavoritos);
    renderizarHistorialFavoritos();
    mostrarMensajeEstado(`"${propuestaSeleccionada.texto}" se guardó en tus favoritos.`, 'exito');
}

/**
 * Elimina un registro del historial de favoritos por su identificador único y actualiza localStorage.
 */
function eliminarPropuestaDeFavoritos(identificadorFavorito) {
    estadoAplicacion.historialFavoritos = estadoAplicacion.historialFavoritos.filter(
        (favorito) => favorito.id !== identificadorFavorito
    );
    guardarFavoritosEnAlmacenamiento(estadoAplicacion.historialFavoritos);
    renderizarHistorialFavoritos();
    mostrarMensajeEstado('Propuesta eliminada del historial de favoritos.', 'exito');
}

/**
 * Actualiza el panel visual de favoritos y su contador total.
 */
function renderizarHistorialFavoritos() {
    const contenedorFavoritos = document.getElementById('lista-favoritos');
    const contadorFavoritos = document.getElementById('contador-favoritos');
    if (!contenedorFavoritos || !contadorFavoritos) {
        return;
    }

    contenedorFavoritos.textContent = '';
    const totalFavoritos = estadoAplicacion.historialFavoritos.length;
    contadorFavoritos.textContent = `${totalFavoritos} ${totalFavoritos === 1 ? 'guardado' : 'guardados'}`;

    if (totalFavoritos === 0) {
        const mensajeVacio = document.createElement('p');
        mensajeVacio.className = 'estado-vacio';
        mensajeVacio.textContent = 'Aún no tienes propuestas guardadas en favoritos.';
        contenedorFavoritos.appendChild(mensajeVacio);
        return;
    }

    estadoAplicacion.historialFavoritos.forEach((favoritoGuardado) => {
        const tarjeta = crearTarjetaPropuesta(favoritoGuardado, true);
        contenedorFavoritos.appendChild(tarjeta);
    });
}

/**
 * Muestra alertas visuales de error o confirmación dentro de la interfaz.
 */
function mostrarMensajeEstado(textoMensaje, tipoAlerta) {
    const cajaMensaje = document.getElementById('mensaje-estado');
    if (!cajaMensaje) {
        return;
    }

    cajaMensaje.textContent = textoMensaje;
    cajaMensaje.className = `mensaje-estado ${tipoAlerta}`;
}

/**
 * Limpia el cuadro de mensajes cuando una operación se ejecuta sin fallos.
 */
function ocultarMensajeEstado() {
    const cajaMensaje = document.getElementById('mensaje-estado');
    if (!cajaMensaje) {
        return;
    }

    cajaMensaje.textContent = '';
    cajaMensaje.className = 'mensaje-estado oculto';
}

/**
 * Coordina el flujo al enviar el formulario: validación, depuración de palabras, generación y renderizado.
 */
function manejarEnvioFormulario(eventoEnvio) {
    eventoEnvio.preventDefault();

    const selectorSector = document.getElementById('selector-sector');
    const entradaPalabrasClave = document.getElementById('entrada-palabras-clave');
    if (!selectorSector || !entradaPalabrasClave) {
        return;
    }

    const sectorSeleccionadoId = selectorSector.value;
    const textoPalabrasClave = entradaPalabrasClave.value;

    const resultadoValidacion = validarEntradaBranding(sectorSeleccionadoId, textoPalabrasClave);
    if (!resultadoValidacion.esValido) {
        mostrarMensajeEstado(resultadoValidacion.mensajeError, 'error');
        return;
    }

    ocultarMensajeEstado();

    const sectorComercial = estadoAplicacion.catalogoSectores.find(
        (sector) => sector.id === sectorSeleccionadoId
    );
    if (!sectorComercial) {
        mostrarMensajeEstado('No se pudo encontrar la configuración del sector seleccionado.', 'error');
        return;
    }

    const palabrasLimpias = extraerPalabrasClave(textoPalabrasClave);
    if (palabrasLimpias.length === 0) {
        mostrarMensajeEstado('Ingresa palabras clave válidas para generar propuestas.', 'error');
        return;
    }

    const propuestasGeneradas = generarPropuestasMarca(sectorComercial, palabrasLimpias);
    renderizarSugerencias(propuestasGeneradas, sectorComercial.nombre);
}

// Arranque controlado cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarAplicacion);