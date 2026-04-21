# 🌿 단비학교 통합 관리 시스템

> 산촌교육마을 단비학교를 위한 출결 · 급여 · 공지사항 통합 관리 웹앱

![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)
![React](https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📱 데모

🔗 **[https://danbi-school.web.app](https://danbi-school.web.app)**

---

## ✨ 주요 기능

### 👨‍💼 관리자
- 가입 신청 승인 / 거절
- 구성원 추가 · 수정 · 삭제 (교사, 학생, 관리자)
- 전체 출결 현황 조회 · 수정 · 삭제
- 교사별 급여 관리 및 엑셀 다운로드
- 공지사항 작성 · 삭제 (이미지 첨부 가능)

### 👩‍🏫 교사
- 날짜 · 교시별 출석 체크 (출석 / 지각 / 결석)
- 출석부 수정 및 삭제
- 출석부 엑셀 다운로드
- 담당 과목 표시
- 본인 수업 시간 및 급여 현황 확인

### 📚 학생
- 본인 출결 현황 확인
- 출석률 통계

### 👨‍👩‍👧 학부모
- 로그인 없이 공지사항 열람

---

## 🛠 기술 스택

| 항목 | 기술 |
|------|------|
| Frontend | React 18 |
| 인증 | Firebase Authentication |
| 데이터베이스 | Cloud Firestore |
| 파일 저장 | Firebase Storage |
| 배포 | Firebase Hosting |
| 엑셀 | xlsx |
| 폰트 | Pretendard |

---

## 🚀 설치 및 실행

### 1. 저장소 클론

```bash
git clone https://github.com/your-id/danbi-school.git
cd danbi-school
```

### 2. 패키지 설치

```bash
npm install
```

### 3. Firebase 설정

[Firebase 콘솔](https://console.firebase.google.com)에서 새 프로젝트를 만들고 `src/firebase.js` 파일에 본인의 설정값을 입력하세요:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 4. Firebase 서비스 활성화

Firebase 콘솔에서 아래 서비스를 활성화하세요:

- **Authentication** → 이메일/비밀번호, Google 로그인 사용 설정
- **Firestore Database** → 테스트 모드로 시작
- **Storage** → 테스트 모드로 시작

### 5. Firestore 보안 규칙 설정

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
    match /notices/{doc} {
      allow read: if true;
    }
  }
}
```

### 6. Storage 보안 규칙 설정

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

### 7. 로컬 실행

```bash
npm start
```

---

## 🔑 첫 관리자 계정 설정

1. 앱에서 회원가입 신청 (관리자 역할 선택)
2. [Firebase 콘솔](https://console.firebase.google.com) → Firestore → `users` 컬렉션
3. 해당 계정 문서에서:
   - `status` → `approved`
   - `role` → `admin`

---

## 📦 배포

```bash
npm run build
firebase deploy
```

---

## 📁 프로젝트 구조

```
src/
├── components/
│   ├── Layout.js         # 사이드바 + 상단바 레이아웃
│   ├── ProtectedRoute.js # 역할 기반 라우트 보호
│   └── Toast.js          # 알림 메시지
├── contexts/
│   └── AuthContext.js    # 인증 상태 관리
├── hooks/
│   └── useFirestore.js   # Firestore 훅
├── pages/
│   ├── LoginPage.js      # 로그인 / 가입 신청
│   ├── DashboardPage.js  # 대시보드
│   ├── CheckinPage.js    # 출석 체크 (교사)
│   ├── AttendancePage.js # 출결 현황 (관리자)
│   ├── SalaryPage.js     # 급여 관리 (관리자)
│   ├── NoticesPage.js    # 공지사항
│   └── MembersPage.js    # 구성원 관리
└── utils/
    ├── constants.js      # 교시 정보, 급여 단가 등
    └── exportExcel.js    # 엑셀 내보내기
```

---

## 📄 라이선스

MIT License © 단비학교
