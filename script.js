
const STORAGE_KEY = "campusconnect_students_v1";

let students = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
);

let pendingDeleteId = null;

// SAVE STUDENTS

function saveStudents() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(students)
    );
}

// GENERATE STUDENT ID

function makeId() {
    return "STU-" +
        Date.now().toString().slice(-7) +
        Math.floor(Math.random() * 90 + 10);
}

// GET ELEMENT

const $ = id => document.getElementById(id);

// ESCAPE HTML

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// NOTIFICATION

function notify(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// RESET FORM

function resetForm() {
    $("studentForm").reset();
    $("studentId").value = "";

    $("formTitle").textContent = "Register a Student";
    $("submitBtn").textContent = "+ Register Student";
}

// UPDATE COURSE FILTER

function refreshCourseFilter() {
    const current = $("courseFilter").value;

    const courses = [
        ...new Set(students.map(s => s.course))
    ].sort();

    $("courseFilter").innerHTML =
        '<option value="">All Courses</option>' +
        courses.map(course =>
            `<option value="${escapeHTML(course)}">
                ${escapeHTML(course)}
            </option>`
        ).join("");

    $("courseFilter").value =
        courses.includes(current) ? current : "";
}

// DISPLAY STUDENTS

function render() {

    const query = $("searchInput").value
        .trim()
        .toLowerCase();

    const course = $("courseFilter").value;

    const filtered = students.filter(student => {

        const matchesSearch = [
            student.name,
            student.email,
            student.id,
            student.course
        ].some(value =>
            String(value || "").toLowerCase().includes(query)
        );

        return matchesSearch &&
            (!course || student.course === course);
    });

    // UPDATE STATISTICS

    $("totalCount").textContent = students.length;

    $("activeCount").textContent = students.length;

    const now = new Date();

    $("monthCount").textContent = students.filter(student => {
        const date = new Date(student.createdAt);

        return date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear();
    }).length;

    $("listCount").textContent = students.length;

    $("showingText").textContent =
        `Showing ${filtered.length} of ${students.length} students`;

    // EMPTY TABLE

    if (filtered.length === 0) {

        $("studentTable").innerHTML = `
            <tr>
                <td colspan="6" class="empty">
                    ${students.length
                        ? "No matching students found."
                        : "No students registered yet."}
                </td>
            </tr>
        `;

        return;
    }

    // DISPLAY TABLE

    $("studentTable").innerHTML = filtered.map(student => `

        <tr>

            <td>
                <div class="student-name">
                    ${escapeHTML(student.name)}
                </div>

                <div class="student-email">
                    ${escapeHTML(student.email)}
                </div>
            </td>

            <td class="student-id">
                ${escapeHTML(student.id)}
            </td>

            <td>
                ${escapeHTML(student.course)}
            </td>

            <td>
                ${escapeHTML(student.year)}
            </td>

            <td>
                <span class="status">Active</span>
            </td>

            <td>
                <div class="actions">

                    <button
                        class="icon-btn"
                        data-edit="${escapeHTML(student.id)}">
                        ✎ Edit
                    </button>

                    <button
                        class="icon-btn delete"
                        data-delete="${escapeHTML(student.id)}">
                        ×
                    </button>

                </div>
            </td>

        </tr>

    `).join("");
}

// REGISTER OR UPDATE STUDENT

$("studentForm").addEventListener("submit", function(event) {

    event.preventDefault();

    if (!this.reportValidity()) return;

    const id = $("studentId").value;

    const email = $("email").value.trim().toLowerCase();

    // CHECK DUPLICATE EMAIL

    const duplicate = students.find(student =>
        student.email.toLowerCase() === email &&
        student.id !== id
    );

    if (duplicate) {
        $("email").setCustomValidity(
            "This email is already registered."
        );

        $("email").reportValidity();
        return;
    }

    $("email").setCustomValidity("");

    // STUDENT DATA

    const student = {

        id: id || makeId(),

        name: $("fullName").value.trim(),

        email: email,

        phone: $("phone").value.trim(),

        dob: $("dob").value,

        gender: $("gender").value,

        course: $("course").value,

        year: $("year").value,

        address: $("address").value.trim(),

        createdAt: id
            ? students.find(s => s.id === id)?.createdAt ||
                new Date().toISOString()
            : new Date().toISOString()
    };

    // UPDATE OR ADD

    if (id) {

        students = students.map(s =>
            s.id === id ? student : s
        );

        notify("Student details updated successfully!");

    } else {

        students.unshift(student);

        notify("Student registered successfully! ID: " + student.id);
    }

    saveStudents();

    refreshCourseFilter();

    render();

    resetForm();

});

// CLEAR EMAIL VALIDATION MESSAGE

$("email").addEventListener("input", () => {
    $("email").setCustomValidity("");
});

// EDIT AND DELETE

$("studentTable").addEventListener("click", function(event) {

    const editButton = event.target.closest("[data-edit]");

    const deleteButton = event.target.closest("[data-delete]");

    // EDIT STUDENT

    if (editButton) {

        const student = students.find(s =>
            s.id === editButton.dataset.edit
        );

        if (!student) return;

        $("studentId").value = student.id;

        $("fullName").value = student.name;

        $("email").value = student.email;

        $("phone").value = student.phone;

        $("dob").value = student.dob;

        $("gender").value = student.gender || "";

        $("course").value = student.course;

        $("year").value = student.year;

        $("address").value = student.address || "";

        $("formTitle").textContent = "Edit Student Details";

        $("submitBtn").textContent = "Save Changes";

        $("registration").scrollIntoView({
            behavior: "smooth"
        });
    }

    // DELETE STUDENT

    if (deleteButton) {

        pendingDeleteId = deleteButton.dataset.delete;

        $("deleteDialog").showModal();
    }

});

// CONFIRM DELETE

$("confirmDelete").addEventListener("click", function() {

    if (!pendingDeleteId) return;

    students = students.filter(student =>
        student.id !== pendingDeleteId
    );

    saveStudents();

    refreshCourseFilter();

    render();

    if ($("studentId").value === pendingDeleteId) {
        resetForm();
    }

    $("deleteDialog").close();

    pendingDeleteId = null;

    notify("Student record deleted successfully!");

});

// CANCEL DELETE

$("cancelDelete").addEventListener("click", function() {

    $("deleteDialog").close();

    pendingDeleteId = null;

});

// SEARCH STUDENTS

$("searchInput").addEventListener("input", render);

// FILTER STUDENTS

$("courseFilter").addEventListener("change", render);

// CLEAR FORM

$("clearBtn").addEventListener("click", function() {
    resetForm();
});

// CLEAR ALL RECORDS

$("clearAllBtn").addEventListener("click", function() {

    if (students.length === 0) {
        notify("No records to clear.");
        return;
    }

    const confirmClear = confirm(
        "Are you sure you want to delete all student records?"
    );

    if (confirmClear) {

        students = [];

        saveStudents();

        refreshCourseFilter();

        render();

        resetForm();

        notify("All records deleted.");
    }

});

// EXPORT STUDENTS TO CSV

$("exportBtn").addEventListener("click", function() {

    if (students.length === 0) {
        notify("No student records to export.");
        return;
    }

    const columns = [
        "id",
        "name",
        "email",
        "phone",
        "dob",
        "gender",
        "course",
        "year",
        "address",
        "createdAt"
    ];

    const csvCell = value =>
        '"' + String(value ?? "").replace(/"/g, '""') + '"';

    const csv = [
        columns.join(","),

        ...students.map(student =>
            columns.map(key =>
                csvCell(student[key])
            ).join(",")
        )

    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "campusconnect-students.csv";

    link.click();

    URL.revokeObjectURL(url);

    notify("CSV exported successfully!");

});

// CURRENT YEAR

$("currentYear").textContent = new Date().getFullYear();

// INITIALIZE APPLICATION

refreshCourseFilter();

render();
