import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  update,
  remove,
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCJKiDPp_oKfU6nzoJ76JWJB8pXsBIEtN8",
  authDomain: "to-do-backend-3bb04.firebaseapp.com",
  projectId: "to-do-backend-3bb04",
  storageBucket: "to-do-backend-3bb04.firebasestorage.app",
  messagingSenderId: "585408319613",
  appId: "1:585408319613:web:6f7c7205c46dd5bfcca114",
  databaseURL: "https://to-do-backend-3bb04-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const todosRef = ref(db, "todos");

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const list = document.getElementById("todo-list");
  const dateInput = document.getElementById("todo-date");
  const timeInput = document.getElementById("todo-time");

  function setDefaultDateTime() {
    const now = new Date();

    if (dateInput) {
      dateInput.value = now.toISOString().slice(0, 10);
    }

    if (timeInput) {
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      timeInput.value = `${hh}:${mm}`;
    }
  }

  setDefaultDateTime();

  // Firebase에 할일 추가
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const text = input.value.trim();
    const date = dateInput.value;
    const time = timeInput.value;

    if (!text) {
      alert("할 일을 입력하세요.");
      return;
    }

    if (!date || !time) {
      alert("날짜와 시간을 선택하세요.");
      return;
    }

    const scheduledAt = new Date(`${date}T${time}:00`).getTime();

    try {
      await push(todosRef, {
        text,
        date,
        time,
        scheduledAt,
        createdAt: Date.now(),
      });
      input.value = "";
      setDefaultDateTime();
      input.focus();
    } catch (e) {
      console.error(e);
      alert("할 일을 저장하는 중 오류가 발생했습니다.");
    }
  });

  // Firebase에 저장된 할일 목록 실시간 반영
  onValue(todosRef, (snapshot) => {
    list.innerHTML = "";

    const data = snapshot.val();
    if (!data) return;

    // 예정 시간 기준 정렬
    const entries = Object.entries(data).sort(
      (a, b) =>
        (a[1].scheduledAt || a[1].createdAt || 0) -
        (b[1].scheduledAt || b[1].createdAt || 0)
    );

    for (const [id, todo] of entries) {
      if (!todo || typeof todo.text !== "string") continue;
      renderTodoItem(list, id, todo.text, todo.date, todo.time);
    }
  });
});

function renderTodoItem(listElement, id, text, date, time) {
  const li = document.createElement("li");
  li.className = "todo-item";

  const content = document.createElement("div");
  content.className = "todo-content";

  const span = document.createElement("div");
  span.className = "todo-text";
  span.textContent = text;

  const meta = document.createElement("div");
  meta.className = "todo-meta";
  if (date || time) {
    const datePart = date || "";
    const timePart = time || "";
    const space = datePart && timePart ? " " : "";
    meta.textContent = `${datePart}${space}${timePart}`;
  } else {
    meta.textContent = "";
  }

  content.appendChild(span);
  content.appendChild(meta);

  const buttons = document.createElement("div");
  buttons.className = "todo-buttons";

  const editBtn = document.createElement("button");
  editBtn.className = "edit-btn";
  editBtn.textContent = "수정";

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "삭제";

  // 수정 (Firebase에 반영)
  editBtn.addEventListener("click", async () => {
    const currentText = span.textContent;
    const newText = prompt("할 일을 수정하세요.", currentText);

    if (newText === null) {
      return;
    }

    const trimmed = newText.trim();
    if (!trimmed) {
      alert("내용이 비어 있습니다.");
      return;
    }

    try {
      await update(ref(getDatabase(), `todos/${id}`), {
        text: trimmed,
      });
    } catch (e) {
      console.error(e);
      alert("수정하는 중 오류가 발생했습니다.");
    }
  });

  // 삭제 (Firebase에서 제거)
  deleteBtn.addEventListener("click", async () => {
    if (!confirm("이 항목을 삭제할까요?")) return;

    try {
      await remove(ref(getDatabase(), `todos/${id}`));
    } catch (e) {
      console.error(e);
      alert("삭제하는 중 오류가 발생했습니다.");
    }
  });

  buttons.appendChild(editBtn);
  buttons.appendChild(deleteBtn);

  li.appendChild(content);
  li.appendChild(buttons);
  listElement.appendChild(li);
}
