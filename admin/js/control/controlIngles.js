import { API_BASE_URL } from '../apiConfig.js';

const apiUrlIngles = `${API_BASE_URL}/ingles`;

// Función genérica para cargar ingles de cualquier nivel
function loadIngles(level, containerId) {
    const container = $(containerId);
    container.empty();

    fetch(`${apiUrlIngles}/nivel/${level}`, { cache: 'no-store' })
        .then(response => response.json())
        .then(data => {
            if (Array.isArray(data) && data.length > 0) {
                data.sort((a, b) => a.num_ingles - b.num_ingles);

                let tableHtml = `
                    <table class="table table-striped">
                        <thead>
                            <tr>
                                <th>Número de Ingles</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>`;

                data.forEach(ingles => {
                    tableHtml += `
                        <tr>
                            <td>${ingles.num_ingles}</td>
                            <td>
                                <button onclick="deleteIngles(${ingles.id}, ${level})" class="btn btn-danger">
                                    <i class="fas fa-trash-alt"></i>
                                </button>
                                <button onclick="editIngles(${ingles.id}, ${ingles.num_ingles}, ${level})" class="btn btn-warning">
                                    <i class="fas fa-edit"></i>
                                </button>
                            </td>
                        </tr>`;
                });

                tableHtml += `</tbody></table>`;
                container.html(tableHtml);
            } else {
                container.html('<p>No se encontraron ingles para este nivel.</p>');
            }
        })
        .catch(error => console.error('Error fetching ingles:', error));
}

$(document).ready(function () {
    const maxLevel = 19;
    for (let level = 1; level <= maxLevel; level++) {
        loadIngles(level, '#inglesNivel' + level);
    }

    // Delegación de eventos para formularios de creación de inglés
    // OJO: los ids generados van en minúsculas (createinglesNivelNForm)
    $(document).on('submit', 'form[id^="createinglesNivel"][id$="Form"]', function(event) {
        event.preventDefault();
        const formId = $(this).attr('id');
        const nivelMatch = formId.match(/createinglesNivel(\d+)Form/);
        if (!nivelMatch) return;
        const level = parseInt(nivelMatch[1]);
        const numeroIngles = $(`#inglesNivel${level}Ingles`).val();
        createIngles(level, numeroIngles, function () {
            $(`#inglesNivel${level}Ingles`).val('');
            $(`#modalCrearinglesNivel${level}`).modal('hide');
            loadIngles(level, '#inglesNivel' + level);
        });
    });

    // Recargar la tabla al hacer clic en la pestaña de inglés
    $(document).on('click', 'a[id^="ingles-"][id$="-tab"]', function() {
        const nivelMatch = $(this).attr('id').match(/ingles-(\d+)-tab/);
        if (nivelMatch) {
            const nivelId = parseInt(nivelMatch[1]);
            loadIngles(nivelId, '#inglesNivel' + nivelId);
        }
    });

    // Función genérica para crear ingles
    function createIngles(level, numeroIngles, callback) {
        fetch(apiUrlIngles, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ num_ingles: numeroIngles, nivel_id: level }),
        })
            .then(async response => {
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.error || data.message || 'No se pudieron crear los certificados de inglés');
                window.tecToast('Certificados de inglés creados');
                callback();
            })
            .catch(error => {
                console.error('Error creating ingles:', error);
                window.tecToast(error.message || 'No se pudieron crear los certificados de inglés', 'error');
            });
    }
});

// Función para eliminar ingles
async function deleteIngles(id, level) {
    const confirmado = await window.tecConfirm('Se eliminará el registro de certificados de inglés de forma permanente.');
    if (!confirmado) return;
    fetch(`${apiUrlIngles}/${id}`, {
        method: 'DELETE',
    })
        .then(async response => {
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.error || data.message || 'No se pudieron eliminar los certificados de inglés');
            loadIngles(level, '#inglesNivel' + level);
            window.tecToast('Certificados de inglés eliminados');
        })
        .catch(error => {
            console.error('Error deleting ingles:', error);
            window.tecToast(error.message || 'No se pudieron eliminar los certificados de inglés', 'error');
        });
}

// Función para editar ingles
async function editIngles(id, currentNumero, level) {
    const valores = await window.tecFormModal('Editar certificados de inglés', [
        { name: 'numero', label: 'Nuevo número de certificados de inglés', value: currentNumero, type: 'number' },
    ]);
    if (!valores || !valores.numero) return;
    fetch(`${apiUrlIngles}/${id}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ num_ingles: valores.numero }),
    })
        .then(async response => {
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.error || data.message || 'No se pudieron actualizar los certificados de inglés');
            loadIngles(level, '#inglesNivel' + level);
            window.tecToast('Certificados de inglés actualizados');
        })
        .catch(error => {
            console.error('Error editing ingles:', error);
            window.tecToast(error.message || 'No se pudieron actualizar los certificados de inglés', 'error');
        });
}

// Exponer funciones al ámbito global para los botones onclick
window.deleteIngles = deleteIngles;
window.editIngles = editIngles;
