/*
 * MULTICONFORT
 * Interfaz del Control Térmico Virtual
 *
 * Los cálculos térmicos se ejecutan en Node.js.
 * Este archivo solamente administra la interfaz.
 */

(() => {

    const $ = (id) => document.getElementById(id);

    const elements = {
        room: $("thermalRoom"),
        roomTemperature: $("roomTemperature"),
        roomCondition: $("roomCondition"),
        roomMode: $("roomMode"),
        unitDisplay: $("unitDisplay"),

        outdoorDisplay: $("outdoorDisplay"),
        indoorDisplay: $("indoorDisplay"),
        targetDisplay: $("targetDisplay"),
        actuatorDisplay: $("actuatorDisplay"),

        setpointDisplay: $("setpointDisplay"),
        outdoorTemperature: $("outdoorTemperature"),
        outdoorValue: $("outdoorValue"),
        initialTemperature: $("initialTemperature"),
        initialValue: $("initialValue"),

        simulationStatus: $("simulationStatus"),
        elapsedTime: $("elapsedTime"),
        controllerState: $("controllerState"),
        controllerMessage: $("controllerMessage"),

        start: $("startSimulation"),
        pause: $("pauseSimulation"),
        reset: $("resetSimulation"),

        lowerSetpoint: $("lowerSetpoint"),
        raiseSetpoint: $("raiseSetpoint")
    };

    let mode = "OFF";
    let setpoint = 22;
    let running = false;
    let busy = false;
    let elapsedSeconds = 0;

    const API = "/control-termico/api";

    async function request(endpoint, data = null) {

        const options = {
            method: data ? "POST" : "GET",
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(`${API}${endpoint}`, options);

        if (!response.ok) {
            throw new Error(`Error del servidor: ${response.status}`);
        }

        return response.json();
    }

    function setMessage(title, message) {
        elements.controllerState.textContent = title;
        elements.controllerMessage.textContent = message;
    }

    function updateModeButtons() {

        document.querySelectorAll("[data-mode]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.mode === mode
            );
        });

        elements.roomMode.textContent = `MODO ${mode}`;
    }

    function updateSetpoint() {
        elements.setpointDisplay.textContent = setpoint.toFixed(1);
        elements.targetDisplay.textContent = `${setpoint.toFixed(1)} °C`;
    }

    function updateEnvironmentLabels() {
        elements.outdoorValue.textContent =
            elements.outdoorTemperature.value;

        elements.initialValue.textContent =
            elements.initialTemperature.value;
    }

    function updateDisplay(result) {

        const readings = result.readings || {};
        const control = result.control || {};

        const indoor = Number(readings.indoorTemperature);
        const outdoor = Number(readings.outdoorTemperature);

        if (Number.isFinite(indoor)) {
            elements.roomTemperature.textContent =
                `${indoor.toFixed(1)} °C`;

            elements.indoorDisplay.textContent =
                `${indoor.toFixed(1)} °C`;
        }

        if (Number.isFinite(outdoor)) {
            elements.outdoorDisplay.textContent =
                `${outdoor.toFixed(1)} °C`;
        }

        elements.targetDisplay.textContent =
            `${setpoint.toFixed(1)} °C`;

        const activeMode = control.activeMode || "OFF";

        elements.unitDisplay.textContent = activeMode;
        elements.actuatorDisplay.textContent =
            activeMode === "OFF" ? "INACTIVO" : activeMode;

        elements.room.classList.remove("heating", "cooling");

        if (activeMode === "HEAT") {
            elements.room.classList.add("heating");
            elements.roomCondition.textContent = "Calefacción activa";
            setMessage("Calefacción activa", "El espacio está recibiendo energía térmica.");
        } else if (activeMode === "COOL") {
            elements.room.classList.add("cooling");
            elements.roomCondition.textContent = "Refrigeración activa";
            setMessage("Refrigeración activa", "El espacio está cediendo energía térmica.");
        } else {
            elements.roomCondition.textContent = "Sin climatización activa";
            setMessage("En espera", "Los actuadores virtuales están inactivos.");
        }

        elapsedSeconds = result.elapsedSeconds || elapsedSeconds;

        const minutes = Math.floor(elapsedSeconds / 60);
        const seconds = elapsedSeconds % 60;

        elements.elapsedTime.textContent =
            `Tiempo simulado: ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    async function configure() {

        await request("/configure", {
            mode,
            setpoint,
            outdoorTemperature: Number(elements.outdoorTemperature.value),
            indoorTemperature: Number(elements.initialTemperature.value)
        });
    }

    async function startSimulation() {

        if (busy || running) return;

        busy = true;

        try {
            await configure();
            running = true;

            elements.simulationStatus.textContent = "SIMULACIÓN ACTIVA";
            setMessage("Simulación activa", "El motor térmico está ejecutándose.");

            updateModeButtons();

        } catch (error) {
            console.error(error);
            setMessage("Error de conexión", "No se pudo iniciar la simulación.");
        } finally {
            busy = false;
        }
    }

    function pauseSimulation() {

        running = false;
        elements.simulationStatus.textContent = "SIMULACIÓN EN PAUSA";

        setMessage("En pausa", "La evolución térmica está detenida.");
    }

    async function resetSimulation() {

        if (busy) return;

        busy = true;
        running = false;

        try {
            const result = await request("/reset", {
                mode,
                setpoint,
                outdoorTemperature: Number(elements.outdoorTemperature.value),
                indoorTemperature: Number(elements.initialTemperature.value)
            });

            elapsedSeconds = 0;

            updateDisplay(result);

            elements.simulationStatus.textContent = "SIMULACIÓN DETENIDA";

            setMessage("Reiniciada", "El espacio volvió a sus condiciones iniciales.");

        } catch (error) {
            console.error(error);
            setMessage("Error", "No se pudo reiniciar la simulación.");
        } finally {
            busy = false;
        }
    }

    async function simulationStep() {

        if (!running || busy) return;

        busy = true;

        try {
            const result = await request("/step", {});
            updateDisplay(result);
        } catch (error) {
            running = false;
            elements.simulationStatus.textContent = "ERROR DE SIMULACIÓN";
            setMessage("Error de conexión", "No se recibió respuesta del motor térmico.");
            console.error(error);
        } finally {
            busy = false;
        }
    }

    document.querySelectorAll("[data-mode]").forEach(button => {

        button.addEventListener("click", async () => {

            mode = button.dataset.mode;
            updateModeButtons();

            try {
                await request("/configure", { mode, setpoint });
                setMessage("Modo actualizado", `Modo seleccionado: ${mode}`);
            } catch (error) {
                console.error(error);
                setMessage("Pendiente de conexión", "El servidor todavía no está conectado.");
            }
        });
    });

    elements.lowerSetpoint.addEventListener("click", () => {
        setpoint = Math.max(5, setpoint - 0.5);
        updateSetpoint();
    });

    elements.raiseSetpoint.addEventListener("click", () => {
        setpoint = Math.min(35, setpoint + 0.5);
        updateSetpoint();
    });

    elements.outdoorTemperature.addEventListener("input", updateEnvironmentLabels);
    elements.initialTemperature.addEventListener("input", updateEnvironmentLabels);

    elements.start.addEventListener("click", startSimulation);
    elements.pause.addEventListener("click", pauseSimulation);
    elements.reset.addEventListener("click", resetSimulation);

    updateSetpoint();
    updateEnvironmentLabels();
    updateModeButtons();

    setInterval(simulationStep, 1000);

    setMessage(
        "Motor pendiente de conexión",
        "La interfaz está preparada para comunicarse con el servidor."
    );
})();