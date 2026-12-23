const resultOutput = document.getElementById("resultOutput");
const resultStatus = document.getElementById("resultStatus");

async function executeAlgorithm(payload) {
    resultStatus.textContent = "Executing C++ algorithm...";
    resultOutput.textContent = "Please wait while the algorithm runs...";
    const buttons = document.querySelectorAll(".algorithm-card button");
    buttons.forEach(button => button.disabled = true);

    try {
        const response = await fetch("/api/algorithms/run", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Algorithm execution failed.");

        resultStatus.textContent = "Execution successful";
        resultOutput.textContent =
            "ALGORITHM: " + data.algorithm.toUpperCase() +
            "\n\nINPUT:\n" + JSON.stringify(data.input, null, 2) +
            "\n\nC++ OUTPUT:\n" + data.output;

        document.getElementById("resultPanel").scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
        resultStatus.textContent = "Execution failed";
        resultOutput.textContent = error.message;
    } finally {
        buttons.forEach(button => button.disabled = false);
    }
}

function runSort() {
    const input = document.getElementById("sortInput").value.split(",").map(v => v.trim()).filter(Boolean);
    executeAlgorithm({ algorithm: "sort", input });
}

function runHash() {
    executeAlgorithm({
        algorithm: "hash",
        input: document.getElementById("hashDonors").value.trim(),
        target: document.getElementById("hashTarget").value
    });
}

function runHeap() {
    const requests = document.getElementById("heapInput").value.split(",").map(v => v.trim()).filter(Boolean);
    executeAlgorithm({ algorithm: "priority", requests });
}

function runBFS() {
    executeAlgorithm({
        algorithm: "bfs",
        vertices: Number(document.getElementById("bfsVertices").value),
        edges: document.getElementById("bfsEdges").value.trim(),
        start: Number(document.getElementById("bfsStart").value)
    });
}

const api = "/api/records";

function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
}

async function getRecords(path) {
    const response = await fetch(api + path);
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Could not load records.");
    return data;
}

async function submitRecord(form, endpoint, onSuccess) {
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
        const body = Object.fromEntries(new FormData(form).entries());
        const response = await fetch(api + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Could not save record.");
        alert(data.message);
        form.reset();
        await onSuccess();
    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
    }
}

let bankRecords = [];
let hospitalRecords = [];

function fillSelect(id, records, idField, nameField, firstLabel) {
    const select = document.getElementById(id);
    if (!select) return;
    const current = select.value;
    select.innerHTML = `<option value="">${firstLabel}</option>` +
        records.map(item => `<option value="${safe(item[idField])}">${safe(item[nameField])}</option>`).join("");
    if (records.some(item => String(item[idField]) === current)) select.value = current;
}

async function loadBanks() {
    const data = await getRecords("/banks");
    bankRecords = data.data;
    fillSelect("donorBank", bankRecords, "bank_id", "bank_name", "Select blood bank");
    fillSelect("inventoryBank", bankRecords, "bank_id", "bank_name", "Select blood bank");
    document.getElementById("bankCount").textContent = bankRecords.length;
}

async function loadHospitals() {
    const data = await getRecords("/hospitals");
    hospitalRecords = data.data;
    fillSelect("requestHospital", hospitalRecords, "hospital_id", "hospital_name", "Select hospital");
}

async function loadStats() {
    const data = await getRecords("/stats");
    document.getElementById("donorCount").textContent = data.donors;
    document.getElementById("inventoryCount").textContent = data.inventoryRecords;
    document.getElementById("requestCount").textContent = data.activeRequests;
    document.getElementById("bankCount").textContent = bankRecords.length;
}

async function loadDonors() {
    const data = await getRecords("/donors");
    const table = document.getElementById("donorTable");
    table.innerHTML = data.data.length ? data.data.map(d => `
        <tr>
            <td>${safe(d.donor_name)}</td>
            <td>${safe(d.blood_group)}</td>
            <td>${safe(d.age)}</td>
            <td>${safe(d.city)}</td>
            <td>${safe(d.bank_name || "—")}</td>
            <td>${safe(d.availability_status)}</td>
        </tr>`).join("") : '<tr><td colspan="6">No donor records yet.</td></tr>';
}

async function loadInventory() {
    const data = await getRecords("/inventory");
    const table = document.getElementById("inventoryTable");
    table.innerHTML = data.data.length ? data.data.map(i => `
        <tr>
            <td>${safe(i.bank_name)}</td>
            <td>${safe(i.blood_group)}</td>
            <td>${safe(i.units_available)}</td>
            <td>${safe(i.collection_date).slice(0, 10)}</td>
            <td>${safe(i.expiry_date).slice(0, 10)}</td>
        </tr>`).join("") : '<tr><td colspan="5">No inventory records yet.</td></tr>';
}

async function loadRequests() {
    const data = await getRecords("/requests");
    const table = document.getElementById("requestTable");
    table.innerHTML = data.data.length ? data.data.map(r => `
        <tr>
            <td>${safe(r.hospital_name)}</td>
            <td>${safe(r.blood_group)}</td>
            <td>${safe(r.units_required)}</td>
            <td>${safe(r.urgency_level)} / 5</td>
            <td>${safe(r.request_status)}</td>
            <td>${safe(r.created_at).slice(0, 10)}</td>
        </tr>`).join("") : '<tr><td colspan="6">No emergency requests yet.</td></tr>';
}

async function refreshDashboard() {
    try {
        await Promise.all([loadBanks(), loadHospitals()]);
        await Promise.all([loadStats(), loadDonors(), loadInventory(), loadRequests()]);
    } catch (error) {
        console.error("Dashboard loading error:", error);
        resultStatus.textContent = "Database loading error";
        resultOutput.textContent = error.message;
    }
}

document.getElementById("bankForm").addEventListener("submit", event => {
    event.preventDefault();
    submitRecord(event.target, "/banks", refreshDashboard);
});

document.getElementById("hospitalForm").addEventListener("submit", event => {
    event.preventDefault();
    submitRecord(event.target, "/hospitals", refreshDashboard);
});

document.getElementById("donorForm").addEventListener("submit", event => {
    event.preventDefault();
    submitRecord(event.target, "/donors", refreshDashboard);
});

document.getElementById("inventoryForm").addEventListener("submit", event => {
    event.preventDefault();
    submitRecord(event.target, "/inventory", refreshDashboard);
});

document.getElementById("requestForm").addEventListener("submit", event => {
    event.preventDefault();
    submitRecord(event.target, "/requests", refreshDashboard);
});

document.getElementById("menuButton").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
        link.classList.add("active");
        document.getElementById("sidebar").classList.remove("open");
    });
});

refreshDashboard();
