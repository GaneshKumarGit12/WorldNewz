import React from "react";
import { Navigate } from "react-router-dom";

/**
 * Facebook Automation now lives inside the authenticated Admin Console
 * (/admin -> Social Media -> Manage Facebook Pages).
 */
const FacebookSettings: React.FC = () => {
  return <Navigate to="/admin?module=social&tab=pages" replace />;
};

export default FacebookSettings;
