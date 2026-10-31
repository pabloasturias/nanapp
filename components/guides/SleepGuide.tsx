import React from 'react';
import { CareGuide } from './CareGuide';
export const SleepGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="sleep" {...props}/>;
