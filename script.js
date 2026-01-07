// Firebase 초기화 (ES 모듈)
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  remove,
  update,
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYZydQ8ukzQ2vwGcJJe9aGIIgutZCXM9s",
  authDomain: "noona-todo-backend-fc6e8.firebaseapp.com",
  projectId: "noona-todo-backend-fc6e8",
  storageBucket: "noona-todo-backend-fc6e8.firebasestorage.app",
  messagingSenderId: "46360747880",
  appId: "1:46360747880:web:34ab0a99fed3246847c0dd",
  databaseURL: "https://noona-todo-backend-fc6e8-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);

// Realtime Database 인스턴스
const db = getDatabase(app);
const todosRef = ref(db, "todos");

// 클라이언트에서 사용하는 상태 (Firebase와 동기화)
let todos = [];

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const emptyMessage = document.getElementById("empty-message");

function renderEmptyState() {
  if (todos.length === 0) {
    emptyMessage.classList.remove("hidden");
  } else {
    emptyMessage.classList.add("hidden");
  }
}

function createTodoElement(todo) {
  const li = document.createElement("li");
  li.className = "todo-item";
  li.dataset.id = String(todo.id);

  // 텍스트 영역
  const textSpan = document.createElement("span");
  textSpan.className = "todo-text";
  textSpan.textContent = todo.text;
  if (todo.completed) {
    textSpan.classList.add("completed");
  }

  // 클릭 시 완료 토글
  textSpan.addEventListener("click", () => {
    toggleComplete(todo.id);
  });

  // 버튼 영역
  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn icon";
  editBtn.title = "수정";
  editBtn.innerHTML = "✎";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn icon";
  deleteBtn.title = "삭제";
  deleteBtn.innerHTML = "🗑";

  editBtn.addEventListener("click", () => {
    startEdit(todo.id);
  });

  deleteBtn.addEventListener("click", () => {
    deleteTodo(todo.id);
  });

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(textSpan);
  li.appendChild(actions);

  return li;
}

function renderListFromState() {
  list.innerHTML = "";
  todos.forEach((todo) => {
    const el = createTodoElement(todo);
    list.appendChild(el);
  });
  renderEmptyState();
}

function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  // Firebase Realtime Database에 새 할 일 추가
  push(todosRef, {
    text: trimmed,
    completed: false,
    createdAt: Date.now(),
  }).catch((error) => {
    console.error("할 일 추가 중 오류:", error);
    alert("할 일 추가에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  });
}

function deleteTodo(id) {
  // Firebase에서 해당 할 일 삭제
  const todoRef = ref(db, `todos/${id}`);
  remove(todoRef).catch((error) => {
    console.error("할 일 삭제 중 오류:", error);
    alert("할 일 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  });
}

function toggleComplete(id) {
  const todo = todos.find((t) => String(t.id) === String(id));
  if (!todo) return;

  const todoRef = ref(db, `todos/${id}`);
  update(todoRef, { completed: !todo.completed }).catch((error) => {
    console.error("완료 상태 변경 중 오류:", error);
    alert("완료 상태 변경에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  });
}

function startEdit(id) {
  const todo = todos.find((t) => String(t.id) === String(id));
  if (!todo) return;

  const li = list.querySelector(`li[data-id="${id}"]`);
  if (!li) return;

  const textSpan = li.querySelector(".todo-text");
  const actions = li.querySelector(".todo-actions");
  if (!textSpan || !actions) return;

  // 기존 요소 숨기기
  textSpan.classList.add("hidden");
  actions.classList.add("hidden");

  // 인라인 입력창 생성
  const editInput = document.createElement("input");
  editInput.type = "text";
  editInput.value = todo.text;
  editInput.className = "todo-edit-input";

  const editActions = document.createElement("div");
  editActions.className = "todo-actions";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "btn icon";
  saveBtn.title = "저장";
  saveBtn.textContent = "저장";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn icon";
  cancelBtn.title = "취소";
  cancelBtn.textContent = "취소";

  function finishEdit(save) {
    if (save) {
      const newText = editInput.value.trim();
      if (newText) {
        const todoRef = ref(db, `todos/${id}`);
        update(todoRef, { text: newText }).catch((error) => {
          console.error("할 일 수정 중 오류:", error);
          alert("할 일 수정에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        });
      }
    }

    // 편집 요소 제거
    editInput.remove();
    editActions.remove();

    // 기존 요소 복원
    textSpan.classList.remove("hidden");
    actions.classList.remove("hidden");
  }

  saveBtn.addEventListener("click", () => finishEdit(true));
  cancelBtn.addEventListener("click", () => finishEdit(false));

  editInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      finishEdit(true);
    } else if (e.key === "Escape") {
      finishEdit(false);
    }
  });

  editActions.appendChild(saveBtn);
  editActions.appendChild(cancelBtn);

  li.insertBefore(editInput, textSpan);
  li.appendChild(editActions);

  editInput.focus();
  editInput.select();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  addTodo(input.value);
  input.value = "";
  input.focus();
});

// 초기 상태 렌더링
renderEmptyState();

// Firebase의 todos 경로를 실시간으로 구독하여 목록 동기화
onValue(
  todosRef,
  (snapshot) => {
    const data = snapshot.val() || {};
    todos = Object.entries(data).map(([id, value]) => ({
      id,
      text: value.text ?? "",
      completed: !!value.completed,
    }));
    renderListFromState();
  },
  (error) => {
    console.error("할 일 목록을 불러오는 중 오류:", error);
  }
);


