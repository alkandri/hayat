import React from "react";
import { useAssessmentEngine } from "./useAssessmentEngine";

// Mock Modal to satisfy imports if missing
const Modal = ({ children, onClose, dir }: any) => (
  <div className="modal-backdrop">
    <div className="modal-content" dir={dir}>
      {children}
    </div>
  </div>
);

interface Props {
  engine: ReturnType<typeof useAssessmentEngine>;
  onClose: () => void;
}

export function ConfirmFinishModal({ engine, onClose }: Props) {
  const { answeredCount, TOTAL, finish, finishError } = engine;
  const partial = answeredCount < TOTAL;
  return (
    <Modal onClose={onClose} dir="rtl">
      <h3>هل أنت متأكد؟</h3>
      {partial && (
        <p className="text-sm text-amber-600">
          أجبت على {answeredCount} من {TOTAL}: ستُحتسب نتيجتك من الأسئلة
          المُجابة فقط.
        </p>
      )}
      <button
        className="btn btn-primary w-full"
        onClick={() => {
          finish();
          onClose();
        }}
      >
        {" "}
        {/* ✅ always calls finish */}
        نعم، إنهاء وعرض النتيجة
      </button>
      {finishError && (
        <p role="alert" className="text-red-600 text-sm mt-2">
          {finishError}
        </p>
      )}
      <button className="btn btn-secondary w-full mt-2" onClick={onClose}>
        لا، متابعة الاختبار
      </button>
    </Modal>
  );
}
