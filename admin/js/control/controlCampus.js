import { API_BASE_URL } from '../apiConfig.js';

const apiUrlCampus = `${API_BASE_URL}/campus`;

// Función genérica para cargar campus de cualquier nivel
function loadCampus(level, containerId) {
    const container = $(containerId);
    container.empty();

    fetch(`${apiUrlCampus}/nivel/${level}`, { cache: 'no-store' })
        .then(response => response.json())
        .then(data => {
            if (Array.isArray(data) && data.length > 0) {
                data.sort((a, b) => a.nombre.localeCompare(b.nombre));

                let tableHtml = `
                    <table class="table table-striped">
                        <thead>
                            <tr>
                                <th>Nombre</th>
                                <th>Categoría</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>`;

                data.forEach(campus => {
                    tableHtml += `
                        <tr>
                            <td>${campus.nombre}</td>
                            <td>${campus.categoria_coleg}</td>
                            <td>
                                <button onclick="deleteCampus(${campus.id}, ${level})" class="btn btn-danger">
                                    <i class="fas fa-trash-alt"></i>
                                </button>
                                <button onclick="editCampus(${campus.id}, '${campus.nombre}', '${campus.categoria_coleg}', ${level})" class="btn btn-warning">
                                    <i class="fas fa-edit"></i>
                                </button>
                            </td>
                        </tr>`;
                });

                tableHtml += `
                        </tbody>
                    </table>`;

                container.html(tableHtml);
            } else {
                container.html('<p>No se encontraron campus para mostrar.</p>');
            }
        })
        .catch(error => console.error('Error fetching campus:', error));
}

$(document).ready(function () {
    
    const maxLevel = 19;
    for (let level = 1; level <= maxLevel; level++) {
        loadCampus(level, '#campusNivel' + level);
    }

    // Delegación de eventos para formularios de creación de campus
    $(document).on('submit', 'form[id^="createcampusNivel"][id$="Form"]', function(event) {
        event.preventDefault();
        const formId = $(this).attr('id');
        // Extraer el número de nivel del id del formulario
        const nivelMatch = formId.match(/createcampusNivel(\d+)Form/);
        if (!nivelMatch) return;
        const level = parseInt(nivelMatch[1]);
        const name = $(`#campusNivel${level}Name`).val();
        const category = $(`#campusNivel${level}Category`).val();
        createCampus(level, name, category, function () {
            $(`#campusNivel${level}Name`).val('');
            $(`#campusNivel${level}Category`).val('');
            $(`#modalCrearcampusNivel${level}`).modal('hide');
            loadCampus(level, '#campusNivel' + level);
        });
    });

    // Función genérica para crear campus
    function createCampus(level, name, category, callback) {
        fetch(apiUrlCampus, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ nombre: name, categoria_coleg: category, nivel_id: level }),
        })
            .then(async response => {
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.error || data.message || 'No se pudo crear el campus');
                window.tecToast('Campus creado');
                callback();
            })
            .catch(error => {
                console.error('Error creating campus:', error);
                window.tecToast(error.message || 'No se pudo crear el campus', 'error');
            });
    }
});

// Función para eliminar campus
async function deleteCampus(id, level) {
    const confirmado = await window.tecConfirm('Se quitará el campus de este nivel (no afecta a otros niveles).');
    if (!confirmado) return;
    // nivel_id (level) va como query: el borrado es POR NIVEL.
    fetch(`${API_BASE_URL}/campus/${id}?nivel_id=${level}`, {
        method: 'DELETE',
    })
        .then(response => {
            if (response.ok) {
                // Recargar lista de campus para el nivel específico
                loadCampus(level, '#campusNivel' + level);
                window.tecToast('Campus eliminado');
            } else {
                return response.json().then(err => { throw new Error(err.message); });
            }
        })
        .catch(error => {
            console.error('Error deleting campus:', error);
            window.tecToast('No se pudo eliminar el campus', 'error');
        });
}

// Función para editar campus
async function editCampus(id, currentName, currentCategory, level) {
    const valores = await window.tecFormModal('Editar campus', [
        { name: 'nombre', label: 'Nombre del campus', value: currentName },
        { name: 'categoria', label: 'Categoría del campus', value: currentCategory },
    ]);
    if (!valores || !valores.nombre || !valores.categoria) return;
    fetch(`${API_BASE_URL}/campus/${id}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
        },
        // nivel_id es obligatorio: la categoría se guarda POR NIVEL (no afecta otros niveles).
        body: JSON.stringify({ nombre: valores.nombre, categoria_coleg: valores.categoria, nivel_id: level }),
    })
        .then(response => {
            if (response.ok) {
                // Recargar lista de campus para el nivel específico
                loadCampus(level, '#campusNivel' + level);
                window.tecToast('Campus actualizado');
            } else {
                return response.json().then(err => { throw new Error(err.message); });
            }
        })
        .catch(error => {
            console.error('Error editing campus:', error);
            window.tecToast('No se pudo actualizar el campus', 'error');
        });
}

// Exponer funciones al ámbito global para los botones onclick
window.deleteCampus = deleteCampus;
window.editCampus = editCampus;
