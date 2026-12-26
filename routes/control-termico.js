const express = require("express");
const router = express.Router();

const {
    createThermalSimulation
} = require("../services/thermal-control/simulation/thermalSimulation");

let simulation = createThermalSimulation({
    sensor: {
        outdoorTemperature: 14,
        indoorTemperature: 19
    },
    controller: {
        mode: "OFF",
        setpoint: 22,
        hysteresis: 0.5,
        heatingPower: 3000,
        coolingPower: 3000
    }
});

function resetSimulation(options = {}) {
    simulation = createThermalSimulation({
        sensor: {
            outdoorTemperature: options.outdoorTemperature ?? 14,
            indoorTemperature: options.indoorTemperature ?? 19
        },
        controller: {
            mode: options.mode ?? "OFF",
            setpoint: options.setpoint ?? 22,
            hysteresis: 0.5,
            heatingPower: 3000,
            coolingPower: 3000
        }
    });

    return simulation;
}

router.get("/", (req, res) => {
    res.render("control-termico/index", {
        title: "Control Térmico Inteligente"
    });
});

router.post("/api/configure", (req, res) => {
    try {
        const {
            mode,
            setpoint,
            outdoorTemperature,
            indoorTemperature
        } = req.body || {};

        const environment = {};

        if (outdoorTemperature !== undefined) {
            if (!Number.isFinite(outdoorTemperature)) {
                return res.status(400).json({
                    error: "Temperatura exterior inválida."
                });
            }
            environment.outdoorTemperature = outdoorTemperature;
        }

        if (indoorTemperature !== undefined) {
            if (!Number.isFinite(indoorTemperature)) {
                return res.status(400).json({
                    error: "Temperatura interior inválida."
                });
            }
            environment.indoorTemperature = indoorTemperature;
        }

        if (Object.keys(environment).length) {
            simulation.updateEnvironment(environment);
        }

        const configuration = {};

        if (mode !== undefined) configuration.mode = mode;

        if (setpoint !== undefined) {
            if (!Number.isFinite(setpoint)) {
                return res.status(400).json({
                    error: "Setpoint inválido."
                });
            }
            configuration.setpoint = setpoint;
        }

        simulation.configureController(configuration);

        res.json({
            success: true,
            readings: simulation.read(),
            message: "Configuración actualizada."
        });

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

router.post("/api/step", (req, res) => {
    try {
        const result = simulation.step();

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

router.post("/api/reset", (req, res) => {
    try {
        const options = req.body || {};

        resetSimulation(options);

        const readings = simulation.read();

        res.json({
            success: true,
            elapsedSeconds: 0,
            readings,
            control: {
                mode: options.mode || "OFF",
                activeMode: "OFF",
                setpoint: options.setpoint ?? 22,
                heatingPower: 0,
                coolingPower: 0
            },
            message: "Simulación reiniciada."
        });

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

module.exports = router;