import { Redirect } from 'expo-router';

import { CoursePickerPrototype } from '@/dev/prototypes/course-picker/course-picker-prototype';

export default function CoursePickerPrototypeScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  return <CoursePickerPrototype />;
}
