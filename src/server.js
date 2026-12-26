const express = require("express");
const fs = require("fs");

const path = require("path");

const config = require("../config/config");

const logger = require("../config/logger");

// Rutas API

const publicacionesRoute = require("../routes/publicaciones");

const systemRoute = require("../routes/system");

const controlTermicoRoute = require("../routes/control-termico");

const assistant =
require("../catalog_engine/ai_query/assistant");
const { resolverPublico } = require("../seo_comercial/public_gate/resolver_publico");
const { resolverSEO2 } = require("../seo_comercial/public_gate/resolver_seo2_test");




// se agrega para tren
const railsenseRoute = require("../routes/railsense");

module.exports = function () {

    const app = express();

    // CATALOGO PUBLICO DE SOLUCIONES VRF
    const catalogoVrfPath = path.join(__dirname, "../contenido_publico/soluciones/catalogo-vrf.json");
    const catalogoVrf = JSON.parse(fs.readFileSync(catalogoVrfPath, "utf8"));
    app.locals.catalogoVrf = catalogoVrf.soluciones;

    // =========================
    // MIDDLEWARES
    // =========================
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));


// =========================
// API MULTICONFORT IA
// =========================

app.post("/api/consulta",(req,res)=>{
    const consulta = req.body.consulta;
    const resultado = resolverPublico(consulta);
    if (!resultado.permitido) {
        return res.status(403).json(resultado);
    }
    if (!resultado.solucion) {
        return res.status(404).json(resultado);
    }
    return res.json(resultado);
});
    



    // =========================
    // FRONTEND (PLATAFORMA)
    // =========================
    app.set("view engine", "ejs");

    app.set("views", path.join(__dirname, "../views"));

    app.use(express.static(path.join(__dirname, "../public")));

    // =========================
    // PLATAFORMA MULTICONFORT
    // =========================
    // =========================
// PLATAFORMA MULTICONFORT
// =========================

app.get("/", (req, res) => {

    res.render("pages/index", {
        title: "MULTICONFORT Plataforma"
    });

});


app.get("/empresa", (req, res) => {

    res.render("pages/empresa", {
        title: "Empresa MULTICONFORT IA"
    });

});


app.get("/plataforma", (req, res) => {

    res.render("pages/plataforma", {
        title: "Plataforma MULTICONFORT IA"
    });

});


app.get("/hvacr", (req, res) => {

    res.render("pages/hvacr", {
        title: "HVACR MULTICONFORT IA"
    });

});


app.get("/bms", (req, res) => {

    res.render("pages/bms", {
        title: "BMS AutomatizaciÃƒÆ’Ã‚Â³n"
    });

});


app.get("/iot", (req, res) => {

    res.render("pages/iot", {
        title: "IoT Industrial"
    });

});


app.get("/tienda", (req, res) => {

    res.render("pages/tienda", {
        title: "Tienda MULTICONFORT IA"
    });

});


app.get("/productos", (req, res) => {

    res.render("pages/productos", {
        title: "Productos MULTICONFORT IA"
    });

});



app.get("/producto/:slug", (req, res) => {
    const catalogoPath = path.join(__dirname, "..", "seo_comercial", "seo_catalogo", "CATALOGO_SEO_PUBLICABLE_V4_TEST.json");
    const catalogo = JSON.parse(fs.readFileSync(catalogoPath, "utf8"));
    const producto = catalogo.find(x => x.slugSEO === req.params.slug);
    if (!producto) return res.status(404).send("Producto no disponible");
    return res.render("pages/producto_V4", { title: producto.descripcion || "Solución MULTICONFORT", producto });
});
app.get("/seo2/:vocablo", (req, res) => {
    const vocablo = req.params.vocablo;
    const resultado = resolverSEO2(vocablo);

    if (!resultado.permitido || !resultado.solucion) {
        return res.status(404).send("SoluciÃ³n SEO2 no disponible");
    }

    const slugificar = texto =>
        String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9-]/g, "")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "");

    const slugEntrada = slugificar(vocablo);
    const slugSolucion = slugificar(resultado.vocablo_solucion);

    if (slugEntrada !== slugSolucion) {
        return res.redirect(301, "/seo2/" + slugSolucion);
    }

    const canonical =
        "https://www.multiconfort.com.mx/seo2/" + slugSolucion;

    return res.render("pages/seo2_publico", {
        title: resultado.solucion.titulo,
        solucion: resultado.solucion,
        canonical,
        indexable: true
    });
});
app.get("/solucion/:vocablo", (req, res) => {
    const resultado = resolverPublico(req.params.vocablo);
    const { obtenerRelaciones } = require("../seo_comercial/public_gate/relaciones_publicas");
    const relaciones = resultado.solucion ? obtenerRelaciones(resultado.solucion, 10) : [];
    if (!resultado.permitido || !resultado.solucion) return res.status(404).send("SoluciÃƒÆ’Ã‚Â³n no disponible");
    return res.render("pages/producto_publico", {
        title: resultado.solucion.titulo,
        solucion: resultado.solucion,
        relaciones
    });
});

app.get("/soluciones", (req, res) => {

    res.render("pages/soluciones", {
        title: "Soluciones MULTICONFORT IA"
    });

});


// RUTA DINAMICA CONTENIDO PUBLICO
app.get("/soluciones/:slug", (req, res) => {
    const slug = req.params.slug;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return res.status(404).send("Contenido no disponible");
    const archivo = path.join(__dirname, "../contenido_publico/soluciones", slug + ".json");
    if (!fs.existsSync(archivo)) return res.status(404).send("Contenido no disponible");
    try {
        const registro = JSON.parse(fs.readFileSync(archivo, "utf8"));
        if (registro.slug !== slug || registro.estado !== "publicado" || registro.indexable !== true) return res.status(404).send("Contenido no disponible");
if (Array.isArray(registro.enlaces_relacionados)) {
    registro.enlaces_relacionados = registro.enlaces_relacionados.map(enlace => {
        const prefijo = "/soluciones/";
        const url = enlace.url || "";

        if (!url.startsWith(prefijo) || !url.endsWith("/")) {
            return { ...enlace, disponible: false };
        }

        const destino = url.slice(prefijo.length, -1);

        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(destino)) {
            return { ...enlace, disponible: false };
        }

        const archivoDestino = path.join(
            __dirname,
            "../contenido_publico/soluciones",
            destino + ".json"
        );

        try {
            if (!fs.existsSync(archivoDestino)) {
                return { ...enlace, disponible: false };
            }

            const relacionado = JSON.parse(
                fs.readFileSync(archivoDestino, "utf8")
            );

            return {
                ...enlace,
                disponible:
                    relacionado.slug === destino &&
                    relacionado.estado === "publicado" &&
                    relacionado.indexable === true
            };
        } catch (error) {
            return { ...enlace, disponible: false };
        }
    });
}

return res.render("contenido/pagina", registro);
    } catch (error) {
        console.error("Error al cargar contenido publico:", error.message);
        return res.status(500).send("Error al cargar el contenido");
    }
});

app.get("/tecnologia", (req, res) => {

    res.render("pages/tecnologia", {
        title: "TecnologÃƒÆ’Ã‚Â­a MULTICONFORT IA"
    });

});


app.get("/embajadores", (req, res) => {

    res.render("pages/embajadores", {
        title: "Embajadores MULTICONFORT IA"
    });

});


app.get("/contacto", (req, res) => {

    res.render("pages/contacto", {
        title: "Contacto MULTICONFORT IA"
    });

});


app.get("/cotizacion", (req, res) => {

    res.render("pages/cotizacion", {
        title: "Solicitar CotizaciÃƒÆ’Ã‚Â³n MULTICONFORT IA"
    });
});   // <-- ESTE faltaba

app.post("/cotizacion", (req, res) => {

    const {
        nombre,
        telefono,
        correo,
        mensaje
    } = req.body;


    console.log("================================");
    console.log("NUEVA SOLICITUD DE COTIZACIÃƒÆ’Ã¢â‚¬Å“N");
    console.log("================================");

    console.log("Nombre:", nombre);
    console.log("TelÃƒÆ’Ã‚Â©fono:", telefono);
    console.log("Correo:", correo);
    console.log("Mensaje:", mensaje);


    res.send(`
    
    <html>
    <head>
        <title>Solicitud recibida</title>
    </head>

    <body style="font-family:Arial;text-align:center;padding:50px">

        <h1>Gracias ${nombre}</h1>

        <p>
        Hemos recibido tu solicitud de cotizaciÃƒÆ’Ã‚Â³n.
        </p>

        <p>
        El equipo MULTICONFORT IA se pondrÃƒÆ’Ã‚Â¡ en contacto contigo.
        </p>

        <br>

        <a href="/">
        Regresar a MULTICONFORT IA
        </a>

    </body>
    </html>

    `);

});




    // =========================
    // API EXISTENTE (NO TOCAR)
    // =========================
    // =========================
    // API EXISTENTE
    // =========================
    app.use("/system", systemRoute);


    // =========================
    // PUBLICACIONES MULTICONFORT
    // =========================

    app.use("/knowhow", publicacionesRoute);


app.use("/control-termico", controlTermicoRoute);


    // =========================
    // MULTICONFORT RAILSENSE
    // =========================
    app.use("/railsense", railsenseRoute);

    // MULTICONFORT RUBIK TOUCH
    app.get("/rubik", (req, res) => {
        res.render("rubik");
    });
    app.use(
        "/rubik",
        express.static(path.join(__dirname, "../rubik/public"))
    );

    // =========================
    // SERVER START
    // =========================
    app.listen(
        config.app.port,
        () => {

            logger.info(
                `Servidor HTTP iniciado en puerto ${config.app.port}`
            );

            logger.info("Plataforma MULTICONFORT activa");
        }
    );

};