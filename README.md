# TRVD_2026_403-ТН_Дикий_Labs

Лабораторні роботи 1-5 з дисципліни ТРВЗД (вебпроєкт TaskFlow Campus).

## Дані студента
- ПІБ: Дикий Павло Дмитрович
- Група: 403-ТН

## Репозиторій
- https://github.com/ssxyvnsxdj/TRVD_2026_403TN_Dykyi_Labs

## Демо відео (ЛР5)
- https://youtu.be/dxVbIVdF878

## Структура
- `lab1/Звіт.md` - функціональні та нефункціональні вимоги
- `lab1/Контрольні_питання.md`
- `lab2/Звіт.md` - техстек, C4, ER-модель
- `lab2/Контрольні_питання.md`
- `lab3/Звіт.md` - серверна частина та API
- `lab3/Контрольні_питання.md`
- `lab4/Звіт.md` - автентифікація, авторизація, RBAC
- `lab4/Контрольні_питання.md`
- `lab5/Звіт.md` - клієнтська частина та інтеграція з API
- `lab5/Контрольні_питання.md`
- `backend/` - FastAPI + SQLAlchemy + JWT
- `frontend/` - React + Axios + Protected Routes
- `tasks/` - вихідні умови лабораторних (PDF)

## Швидкий запуск

### 1) Back-end
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2) Front-end
```bash
cd frontend
npm install
npm run dev
```

