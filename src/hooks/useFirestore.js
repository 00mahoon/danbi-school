import { useState, useEffect, useCallback } from "react";
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc,
  deleteDoc, query, where, orderBy, onSnapshot, setDoc,
  serverTimestamp, limit
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";

export function useAttendance(date, periodId) {
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!date || !periodId) return;
    const key = `${date}_p${periodId}`;
    const docRef = doc(db, "attendance", key);
    const unsub = onSnapshot(docRef, (snap) => {
      setRecords(snap.exists() ? snap.data().records || {} : {});
      setLoading(false);
    });
    return unsub;
  }, [date, periodId]);

  const saveRecord = useCallback(async (studentId, status) => {
    const key = `${date}_p${periodId}`;
    const docRef = doc(db, "attendance", key);
    const snap = await getDoc(docRef);
    const existing = snap.exists() ? snap.data().records || {} : {};
    await setDoc(docRef, {
      date,
      periodId,
      records: { ...existing, [studentId]: status },
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }, [date, periodId]);

  const bulkSave = useCallback(async (statusMap) => {
    const key = `${date}_p${periodId}`;
    const docRef = doc(db, "attendance", key);
    await setDoc(docRef, {
      date,
      periodId,
      records: statusMap,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }, [date, periodId]);

  return { records, loading, saveRecord, bulkSave };
}

export function useAllAttendance() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "attendance"), (snap) => {
      setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  return { data, loading };
}

export function useTeacherHours(periods, teacherId) {
  const { data: allAtt } = useAllAttendance();

  const hours = (allAtt || []).filter(record => {
    const pId = parseInt(record.periodId);
    const period = periods.find(p => p.id === pId);
    return (
      period &&
      period.teacherId === teacherId &&
      Object.keys(record.records || {}).length > 0
    );
  }).length * 2;

  const sessions = (allAtt || [])
    .filter(record => {
      const pId = parseInt(record.periodId);
      const period = periods.find(p => p.id === pId);
      return period && period.teacherId === teacherId && Object.keys(record.records || {}).length > 0;
    })
    .map(record => {
      const pId = parseInt(record.periodId);
      const period = periods.find(p => p.id === pId);
      return { date: record.date, period, records: record.records };
    });

  return { hours, sessions };
}

export function useNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "notices"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setNotices(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  const addNotice = useCallback(async ({ title, content, imageFile }) => {
    let imageUrl = null;
    if (imageFile) {
      const storageRef = ref(storage, `notices/${Date.now()}_${imageFile.name}`);
      await uploadBytes(storageRef, imageFile);
      imageUrl = await getDownloadURL(storageRef);
    }
    await addDoc(collection(db, "notices"), {
      title,
      content,
      imageUrl,
      createdAt: serverTimestamp(),
    });
  }, []);

  const deleteNotice = useCallback(async (id) => {
    await deleteDoc(doc(db, "notices", id));
  }, []);

  return { notices, loading, addNotice, deleteNotice };
}

export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  return { users, loading };
}

export function useStudentAttendance(studentId) {
  const { data: allAtt, loading } = useAllAttendance();

  const myRecords = (allAtt || [])
    .filter(r => r.records && r.records[studentId])
    .map(r => ({
      date: r.date,
      periodId: r.periodId,
      status: r.records[studentId],
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const counts = { present: 0, absent: 0, late: 0 };
  myRecords.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++; });

  return { records: myRecords, counts, loading };
}