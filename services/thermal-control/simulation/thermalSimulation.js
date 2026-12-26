
"use strict";

/**
 * MULTICONFORT IA
 * Coordinador de simulación térmica.
 *
 * Conecta:
 * Sensor virtual -> Controlador -> Modelo térmico.
 *
 * No controla hardware físico.
 */

const { createVirtualSensor } =
    require("../sensors/virtualSensor");

const { createThermalController } =
    require("../engine/thermalController");

const { thermalStep } =
    require("../engine/thermalModel");

function createThermalSimulation(options = {}) {
    const sensor = createVirtualSensor(
        options.sensor || {
            outdoorTemperature: 14,
            indoorTemperature: 19
        }
    );

    const controller = createThermalController(
        options.controller || {
            mode: "HEAT",
            setpoint: 22,
            hysteresis: 0.5,
            heatingPower: 3000,
            coolingPower: 3000
        }
    );

    const parameters = {
        thermalConductance: 150,
        thermalCapacity: 5000000,
        ...(options.thermalParameters || {})
    };

    const dtSeconds = options.dtSeconds ?? 60;

    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
        throw new Error("Intervalo de simulación inválido.");
    }

    let elapsedSeconds = 0;

    function updateEnvironment(values) {
        return sensor.update(values);
    }

    function configureController(values) {
        controller.configure(values);
    }

    function read() {
        return sensor.read();
    }

    function step() {
        const readings = sensor.read();

        const control = controller.update(
            readings.indoorTemperature
        );

        const thermalResult = thermalStep(
            {
                indoorTemperature: readings.indoorTemperature
            },
            {
                outdoorTemperature: readings.outdoorTemperature,
                heatingPower: control.heatingPower,
                coolingPower: control.coolingPower,
                dtSeconds
            },
            parameters
        );

        const updatedReadings = sensor.update({
            indoorTemperature: thermalResult.temperature
        });

        elapsedSeconds += dtSeconds;

        return {
            elapsedSeconds,
            readings: updatedReadings,
            control,
            thermal: thermalResult
        };
    }

    return {
        read,
        step,
        updateEnvironment,
        configureController
    };
}

module.exports = {
    createThermalSimulation
};
