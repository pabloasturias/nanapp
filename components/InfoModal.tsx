import React from 'react';
import { WhyItWorksModal } from './WhyItWorksModal';
export const InfoModal: React.FC<{isOpen:boolean;onClose:()=>void}> = props => <WhyItWorksModal {...props}/>;
