import React from 'react';
import { SafetyNoticeModal } from './SafetyNoticeModal';
export const LegalModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => isOpen ? <SafetyNoticeModal onClose={onClose}/> : null;
