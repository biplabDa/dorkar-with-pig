const defaultConfig = {
  requirementLabel: 'কী প্রয়োজন? *',
  requirementPlaceholder: 'আপনার প্রয়োজন বিস্তারিত লিখুন',
  quantityLabel: 'Quantity',
  quantityPlaceholder: 'পরিমাণ উল্লেখ করুন',
  extraFields: [],
};

const categoryFormConfig = {
  ধান: {
    requirementLabel: 'ধানের কী প্রয়োজন? *',
    requirementPlaceholder: 'যেমন: ৫০ কুইন্টাল চিকন ধান প্রয়োজন',
    quantityLabel: 'ধানের পরিমাণ',
    quantityPlaceholder: 'যেমন: ৫০ কুইন্টাল',
  },
  চাল: {
    requirementLabel: 'চালের কী প্রয়োজন? *',
    requirementPlaceholder: 'যেমন: মিনিকেট চাল প্রয়োজন',
    quantityLabel: 'চালের পরিমাণ',
    quantityPlaceholder: 'যেমন: ১০০০ কেজি',
  },
  পাট: {
    requirementLabel: 'পাটের কী প্রয়োজন? *',
    requirementPlaceholder: 'যেমন: ভালো মানের কাঁচা পাট বিক্রি করতে চাই',
    quantityLabel: 'পাটের পরিমাণ',
    quantityPlaceholder: 'যেমন: ২০ মণ',
  },
  সরিষা: {
    requirementLabel: 'সরিষার কী প্রয়োজন? *',
    requirementPlaceholder: 'যেমন: সরিষা বিক্রি করতে চাই',
    quantityLabel: 'সরিষার পরিমাণ',
    quantityPlaceholder: 'যেমন: ১০ কুইন্টাল',
  },
  'জমি কেনা': {
    requirementLabel: 'কেমন জমি খুঁজছেন? *',
    requirementPlaceholder: 'জমির ধরন, এলাকা ও অন্যান্য চাহিদা লিখুন',
    quantityLabel: 'জমির পরিমাণ',
    quantityPlaceholder: 'যেমন: ৫ কাঠা বা ১ বিঘা',
    extraFields: [
      {key: 'landPurpose', label: 'জমি কী কাজে লাগবে?', placeholder: 'বসতবাড়ি, কৃষি, ব্যবসা ইত্যাদি'},
    ],
  },
  রাজমিস্ত্রি: {
    requirementLabel: 'কী নির্মাণ বা মেরামতের কাজ? *',
    requirementPlaceholder: 'যেমন: ২টি ঘর নির্মাণ করতে হবে',
    quantityLabel: 'কাজের পরিমাণ / শ্রমিক সংখ্যা',
    quantityPlaceholder: 'যেমন: ২টি ঘর বা ৩ জন শ্রমিক',
  },
  'কল মিস্ত্রি': {
    requirementLabel: 'কী ধরনের প্লাম্বিং কাজ? *',
    requirementPlaceholder: 'যেমন: পানির লাইন মেরামত করতে হবে',
    quantityLabel: 'কাজের পরিমাণ',
    quantityPlaceholder: 'যেমন: ২টি বাথরুম',
  },
  'রং মিস্ত্রি': {
    requirementLabel: 'কোথায় রং করাতে চান? *',
    requirementPlaceholder: 'যেমন: বাড়ির ভেতর ও বাইরের দেয়াল',
    quantityLabel: 'কাজের পরিমাণ',
    quantityPlaceholder: 'যেমন: ৩টি ঘর',
  },
  Electrician: {
    requirementLabel: 'কী ধরনের ইলেকট্রিক কাজ? *',
    requirementPlaceholder: 'যেমন: নতুন তার লাগানো বা মেরামত',
    quantityLabel: 'কাজের পরিমাণ',
    quantityPlaceholder: 'যেমন: ২টি ঘর',
  },
  কাঠমিস্ত্রি: {
    requirementLabel: 'কী কাঠের কাজ করাতে চান? *',
    requirementPlaceholder: 'যেমন: দরজা বা আলমারি তৈরি',
    quantityLabel: 'কাজের পরিমাণ',
    quantityPlaceholder: 'যেমন: ২টি দরজা',
  },
  Transport: {
    requirementLabel: 'কী পরিবহন প্রয়োজন? *',
    requirementPlaceholder: 'যেমন: ধান বহনের জন্য ট্রাক প্রয়োজন',
    quantityLabel: 'গাড়ির সংখ্যা / পণ্যের পরিমাণ',
    quantityPlaceholder: 'যেমন: ১টি ট্রাক বা ৫০ বস্তা',
    extraFields: [
      {key: 'pickupLocation', label: 'পণ্য তোলার স্থান', placeholder: 'Pickup location'},
      {key: 'destination', label: 'গন্তব্য', placeholder: 'Delivery location'},
    ],
  },
  Driver: {
    requirementLabel: 'কেমন ড্রাইভার প্রয়োজন? *',
    requirementPlaceholder: 'যেমন: পণ্য পরিবহনের জন্য অভিজ্ঞ ড্রাইভার',
    quantityLabel: 'কতজন / কতদিনের জন্য',
    quantityPlaceholder: 'যেমন: ১ জন, ৩ দিনের জন্য',
    extraFields: [
      {key: 'vehicleType', label: 'গাড়ির ধরন', placeholder: 'Car, truck, tractor ইত্যাদি'},
      {key: 'licenseType', label: 'লাইসেন্সের ধরন', placeholder: 'যেমন: LMV বা transport'},
      {key: 'experience', label: 'অভিজ্ঞতা', placeholder: 'যেমন: ৫ বছর'},
    ],
  },
  অন্যান্য: {
    requirementLabel: 'কী প্রয়োজন? *',
    requirementPlaceholder: 'আপনার প্রয়োজন বিস্তারিত লিখুন',
    quantityLabel: 'পরিমাণ',
    quantityPlaceholder: 'প্রয়োজনীয় পরিমাণ উল্লেখ করুন',
  },
};

export function getCategoryFormConfig(category) {
  return {...defaultConfig, ...(categoryFormConfig[category] || {})};
}
