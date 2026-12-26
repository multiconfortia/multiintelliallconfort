
"use strict";

/**
 * MULTICONFORT IA
 * Controlador térmico universal.
 *
 * Decide cuándo activar calefacción
 * o refrigeración.
 *
 * No calcula la evolución térmica.
 * Esa función corresponde a thermalModel.
 */

function createThermalController(options = {}) {
    let mode = options.mode || "OFF";

    let setpoint = options.setpoint ?? 22;
    let hysteresis = options.hysteresis ?? 0.5;

    let heatingPower = options.heatingPower ?? 3000;
    let coolingPower = options.coolingPower ?? 3000;

    let activeMode = "OFF";

    const validModes = ["HEAT", "COOL", "AUTO", "OFF"];

    function configure(values = {}) {
        if (values.mode !== undefined) {
            if (!validModes.includes(values.mode)) {
                throw new Error("Modo de operación inválido.");
            }

            mode = values.mode;
        }

        if (values.setpoint !== undefined) {
            if (!Number.isFinite(values.setpoint)) {
                throw new Error("Setpoint inválido.");
            }

            setpoint = values.setpoint;
        }

        if (values.hysteresis !== undefined) {
            if (!Number.isFinite(values.hysteresis) ||
                values.hysteresis < 0) {
                throw new Error("Histéresis inválida.");
            }

            hysteresis = values.hysteresis;
        }
    }

    function update(indoorTemperature) {
        if (!Number.isFinite(indoorTemperature)) {
            throw new Error("Temperatura interior inválida.");
        }

        const lowerLimit = setpoint - hysteresis / 2;
        const upperLimit = setpoint + hysteresis / 2;

        if (mode === "OFF") {
            activeMode = "OFF";
        }

        if (mode === "HEAT") {
            if (indoorTemperature <= lowerLimit) {
                activeMode = "HEAT";
            } else if (indoorTemperature >= upperLimit) {
                activeMode = "OFF";
            }
        }

        if (mode === "COOL") {
            if (indoorTemperature >= upperLimit) {
                activeMode = "COOL";
            } else if (indoorTemperature <= lowerLimit) {
                activeMode = "OFF";
            }
        }

        if (mode === "AUTO") {
            if (indoorTemperature <= lowerLimit) {
                activeMode = "HEAT";
            } else if (indoorTemperature >= upperLimit) {
                activeMode = "COOL";
            } else if (activeMode === "HEAT" &&
                       indoorTemperature >= setpoint) {
                activeMode = "OFF";
            } else if (activeMode === "COOL" &&
                       indoorTemperature <= setpoint) {
                activeMode = "OFF";
            }
        }

        return {
            mode,
            activeMode,
            setpoint,
            indoorTemperature,
            hysteresis,
            heatingPower:
                activeMode === "HEAT" ? heatingPower : 0,
            coolingPower:
                activeMode === "COOL" ? coolingPower : 0,
            heatingActive: activeMode === "HEAT",
            coolingActive: activeMode === "COOL"
        };
    }

    return {
        configure,
        update
    };
}

module.exports = {
    createThermalController
};

