const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const dirtyCheckFunctions = `
  const initialFormStateRef = useRef<string>("");

  const handleCloseForm = () => {
    const currentState = JSON.stringify({
      assetId: fieldAssetId,
      description: fieldDescription,
      serialNumber: fieldSerialNumber,
      category: fieldCategory,
      status: fieldStatus,
      location: fieldLocation,
      technician: fieldTechnician,
      serviceOrder: fieldServiceOrder,
      checkOutDate: fieldCheckOutDate,
      expectedReturnDate: fieldExpectedReturnDate,
      actualReturnDate: fieldActualReturnDate,      
      conditionOut: fieldConditionOut,
      conditionIn: fieldConditionIn,
      calibrationDueDate: fieldCalibrationDueDate,
      lastInspectionDate: fieldLastInspectionDate,
      notes: fieldNotes,
      qty: isNaN(Number(fieldQty)) ? 1 : Number(fieldQty),
      qtyUnit: fieldQtyUnit,
      additionalImages: fieldAdditionalImages,
      imagePath: uploadedImagePath,
      pdfPath: uploadedPdfPath
    });

    if (currentState !== initialFormStateRef.current) {
      if (window.confirm("You have unsaved changes. Are you sure you want to close without saving?")) {
        setIsFormOpen(false);
      }
    } else {
      setIsFormOpen(false);
    }
  };
`;

code = code.replace('const openFormModal = (asset: Asset | null = null) => {', dirtyCheckFunctions + '\n  const openFormModal = (asset: Asset | null = null) => {');

const openFormModalEnd = `    setIsFormOpen(true);
  };`;
const openFormModalEndNew = `    setIsFormOpen(true);

    // Give state updates a moment to reflect in state variables, 
    // or we can just build the object here. Since state is async, 
    // we'll build the exact same payload structure using the values we just set.
    const qtyValue = asset ? (asset.qty !== undefined ? asset.qty : 1) : 1;
    initialFormStateRef.current = JSON.stringify({
      assetId: asset ? asset.assetId : \`AST-\${Math.floor(1000 + Math.random() * 9000)}\`,
      description: asset ? asset.description : '',
      serialNumber: asset ? (asset.serialNumber || '') : '',
      category: asset ? (asset.category || '') : (categories[0] || CATEGORIES[0]),
      status: asset ? (asset.status || '') : STATUSES[0],
      location: asset ? (asset.location || '') : '',
      technician: asset ? (asset.technician || '') : '',
      serviceOrder: asset ? (asset.serviceOrder || '') : '',
      checkOutDate: asset ? (asset.checkOutDate || '') : '',
      expectedReturnDate: asset ? (asset.expectedReturnDate || '') : '',
      actualReturnDate: asset ? (asset.actualReturnDate || '') : '',
      conditionOut: asset ? (asset.conditionOut || '') : CONDITIONS[1],
      conditionIn: asset ? (asset.conditionIn || '') : '',
      calibrationDueDate: asset ? (asset.calibrationDueDate || '') : '',
      lastInspectionDate: asset ? (asset.lastInspectionDate || '') : '',
      notes: asset ? (asset.notes || '') : '',
      qty: qtyValue,
      qtyUnit: asset ? (asset.qtyUnit || 'Unit') : 'Unit',
      additionalImages: asset ? (asset.additionalImages || []) : [],
      imagePath: asset ? (asset.imagePath || '') : '',
      pdfPath: asset ? (asset.pdfPath || '') : ''
    });
  };`;

code = code.replace(openFormModalEnd, openFormModalEndNew);

const submitSuccessOld = `        setTimeout(() => {
          setIsFormOpen(false);
        }, 1200);`;
const submitSuccessNew = `        setTimeout(() => {
          setFormSuccess('');
        }, 3000);
        initialFormStateRef.current = JSON.stringify(payload);`;

code = code.replace(submitSuccessOld, submitSuccessNew);

code = code.replace(/<button onClick=\{\(\) => setIsFormOpen\(false\)\} className="text-white hover:text-\[\#D1D1C7\]">/g, '<button onClick={handleCloseForm} className="text-white hover:text-[#D1D1C7]">');
code = code.replace(/<button\s*type="button"\s*onClick=\{\(\) => setIsFormOpen\(false\)\}\s*className="px-4 py-2 bg-\[\#FAF9F6\] hover:bg-gray-100 text-gray-700 rounded text-xs font-semibold border border-\[\#D1D1C7\] transition-colors"\s*>/g, '<button\n                        type="button"\n                        onClick={handleCloseForm}\n                        className="px-4 py-2 bg-[#FAF9F6] hover:bg-gray-100 text-gray-700 rounded text-xs font-semibold border border-[#D1D1C7] transition-colors"\n                      >');

fs.writeFileSync('src/App.tsx', code);
