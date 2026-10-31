import React from 'react';
import { CareGuide } from './CareGuide';
export const SigningGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="signing" {...props}/>;
