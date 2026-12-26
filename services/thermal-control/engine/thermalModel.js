
"use strict";

/**
 * MULTICONFORT IA
 * Motor Universal de Control Térmico
 *
 * Modelo térmico RC de primer orden.
 *
 * Unidades:
 * Temperatura: °C
 * Potencia: W
 * Capacidad térmica: J/K
 * Conductancia térmica: W/K
 * Tiempo: segundos
 */

function thermalStep(state, inputs, parameters) {
    const {
        indoorTemperature,
    } = state;

    const {
        outdoorTemperature,
        heatingPower = 0,
        coolingPower = 0,
        internalGains = 0,
        solarGains = 0,
        dtSeconds,
    } = inputs;

    const {
    thermalConductance = 150,
    thermalCapacity = 5000000,
    additionalTemperature = null,
} = parameters;

    // Validaciones
    const values = [
        indoorTemperature,
        outdoorTemperature,
        heatingPower,
        coolingPower,
        internalGains,
        solarGains,
        dtSeconds,
        thermalConductance,
        thermalCapacity
    ];

    if (!values.every(Number.isFinite)) {
        throw new Error("Parámetros térmicos no válidos.");
    }

    if (
        dtSeconds <= 0 ||
        thermalConductance <= 0 ||
        thermalCapacity <= 0 ||
        heatingPower < 0 ||
        coolingPower < 0
    ) {
        throw new Error("Parámetros fuera de rango.");
    }

    // Potencia térmica neta.
    // Calefacción positiva, enfriamiento negativo.
    const netPower =
        heatingPower -
        coolingPower +
        internalGains +
        solarGains;

    // Temperatura de equilibrio del recinto.
    const equilibriumTemperature =
        outdoorTemperature +
        netPower / thermalConductance;

    // Constante de tiempo térmica.
    const timeConstant =
        thermalCapacity / thermalConductance;

    // Solución exponencial exacta del modelo RC.
    const decay =
        Math.exp(-dtSeconds / timeConstant);

    const newTemperature =
        equilibriumTemperature +
        (indoorTemperature - equilibriumTemperature) * decay;

    return {
        temperature: newTemperature,
        equilibriumTemperature,
	additionalTemperature,
        timeConstant,
        netPower,
        heatLoss: thermalConductance *
            (newTemperature - outdoorTemperature)
    };
}

module.exports = {
    thermalStep
};
