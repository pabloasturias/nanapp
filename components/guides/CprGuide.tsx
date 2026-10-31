import React from 'react';
import { CareGuide } from './CareGuide';
export const CprGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="safety" {...props}/>;
