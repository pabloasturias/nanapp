import React from 'react';
import { CareGuide } from './CareGuide';
export const WalkingGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="walking" {...props}/>;
