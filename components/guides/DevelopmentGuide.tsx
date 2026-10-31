import React from 'react';
import { CareGuide } from './CareGuide';
export const DevelopmentGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="development" {...props}/>;
