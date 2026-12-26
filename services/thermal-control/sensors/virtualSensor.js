
"use strict";

/**
 * MULTICONFORT IA
 * Sensor virtual de temperatura.
 */

function createVirtualSensor(initialValues = {}) {
    let readings = {
        outdoorTemperature:
            initialValues.outdoorTemperature ?? 14,

        indoorTemperature:
            initialValues.indoorTemperature ?? 19,

        updatedAt: new Date().toISOString()
    };

    function update(values = {}) {
        for (const key of [
            "outdoorTemperature",
            "indoorTemperature"
        ]) {
            if (values[key] !== undefined) {
                if (!Number.isFinite(values[key])) {
                    throw new Error(`Lectura inválida: ${key}`);
                }

                readings[key] = values[key];
            }
        }

        readings.updatedAt = new Date().toISOString();

        return read();
    }

    function read() {
        return { ...readings };
    }

    return { read, update };
}

module.exports = { createVirtualSensor };
