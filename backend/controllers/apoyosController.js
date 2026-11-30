const apoyosModel = require('../models/apoyos');
const apoyosNivelModel = require('../models/apoyosNivel');

const getApoyos = (req, res) => {
    apoyosModel.getAllApoyos((err, results) => {
        if (err) {
            res.status(500).send(err);
        } else {
            res.json(results);
        }
    });
};

const getApoyosByNivel = (req, res) => {
    const nivelId = req.params.nivelId;

    apoyosModel.getApoyosByNivel(nivelId, (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(result);
    });
};



const getApoyoById = (req, res) => {
    const id = req.params.id;
    apoyosModel.getApoyoById(id, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: 'Porcentaje de Apoyo estudiantil no encontrado' });
        res.status(200).json(results[0]);
    });
};

// Valida que el porcentaje sea un número real entre 0 y 100. Evita que un
// campo vacío llegue a la BD (antes: 500 "Incorrect decimal value" o filas
// basura en 0.00). Devuelve el número ya parseado, o null si es inválido.
const porcentajeValido = (v) => {
    const s = typeof v === 'string' ? v.trim() : v;
    if (s === '' || s === null || s === undefined) return null;
    const n = parseFloat(s);
    if (Number.isNaN(n) || n < 0 || n > 100) return null;
    return n;
};

const createApoyoWithNivel = (req, res) => {
    const { porcentaje, nivel_id } = req.body;

    const pct = porcentajeValido(porcentaje);
    if (pct === null) {
        return res.status(400).json({ error: 'El porcentaje es obligatorio y debe ser un número entre 0 y 100.' });
    }
    if (!nivel_id) {
        return res.status(400).json({ error: 'Falta el nivel.' });
    }

    // Crea el apoyo
    apoyosModel.createApoyo({ porcentaje: pct }, (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        const apoyo_id = result.insertId;

        // Crea la relación con nivel
        apoyosNivelModel.createApoyoNivel({ apoyo_id, nivel_id }, (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ apoyo_id });
        });
    });
};

const updateApoyoWithNivel = (req, res) => {
    const id = req.params.id;
    const updates = req.body;

    // Si viene porcentaje, debe ser válido (mismo criterio que al crear).
    if (updates.porcentaje !== undefined) {
        const pct = porcentajeValido(updates.porcentaje);
        if (pct === null) {
            return res.status(400).json({ error: 'El porcentaje debe ser un número entre 0 y 100.' });
        }
        updates.porcentaje = pct;
    }

    // Filtrar solo los campos permitidos para la actualización
    const allowedApoyoUpdates = ['porcentaje'];
    const allowedApoyoNivelUpdates = ['nivel_id'];
    const apoyoFieldsToUpdate = {};
    const apoyoNivelFieldsToUpdate = {};

    allowedApoyoUpdates.forEach(field => {
        if (updates[field] !== undefined) {
            apoyoFieldsToUpdate[field] = updates[field];
        }
    });

    allowedApoyoNivelUpdates.forEach(field => {
        if (updates[field] !== undefined) {
            apoyoNivelFieldsToUpdate[field] = updates[field];
        }
    });

    const apoyoUpdatePromise = new Promise((resolve, reject) => {
        if (Object.keys(apoyoFieldsToUpdate).length > 0) {
            apoyosModel.updateApoyo(id, apoyoFieldsToUpdate, (err, result) => {
                if (err) return reject(err);
                resolve(result);
            });
        } else {
            resolve({ affectedRows: 0 });
        }
    });

    const apoyoNivelUpdatePromise = new Promise((resolve, reject) => {
        if (Object.keys(apoyoNivelFieldsToUpdate).length > 0) {
            apoyosNivelModel.updateApoyoNivel(id, apoyoNivelFieldsToUpdate, (err, result) => {
                if (err) return reject(err);
                resolve(result);
            });
        } else {
            resolve({ affectedRows: 0 });
        }
    });

    Promise.all([apoyoUpdatePromise, apoyoNivelUpdatePromise])
        .then(results => {
            const [apoyoResult, apoyoNivelResult] = results;
            // Un UPDATE sin error es exitoso aunque affectedRows sea 0 (mismo valor / idempotente).
            res.json({ message: 'Apoyo y/o nivel actualizado' });
        })
        .catch(err => res.status(500).json({ error: err.message }));
};

const deleteApoyoWithNivel = (req, res) => {
    const apoyo_id = req.params.id;

    // Eliminar los registros de la tabla apoyos_nivel que dependen del apoyo_id
    apoyosNivelModel.deleteApoyoNivel(apoyo_id, (err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        // Una vez eliminados los registros de apoyos_nivel, elimina el apoyo en apoyosestudiantiles
        apoyosModel.deleteApoyo(apoyo_id, (err) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.status(200).json({ message: 'Apoyo y relaciones de nivel eliminados' });
        });
    });
};



module.exports = {
    getApoyos,
    getApoyosByNivel,
    // getRangosPorcentajeApoyo,
    getApoyoById,
    createApoyoWithNivel,
    updateApoyoWithNivel,
    deleteApoyoWithNivel
};
