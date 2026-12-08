import type { ImageSourcePropType } from 'react-native';

/**
 * Product photos bundled with the app (assets/products/<product id>.jpg).
 * Metro needs a static require() for every image, so they are listed here.
 * To use a real studio photo, replace the .jpg with the same file name.
 */
export const PRODUCT_IMAGES: Record<string, ImageSourcePropType> = {
  t1: require('../../../../assets/products/t1.jpg'),
  t2: require('../../../../assets/products/t2.jpg'),
  t3: require('../../../../assets/products/t3.jpg'),
  t4: require('../../../../assets/products/t4.jpg'),
  t5: require('../../../../assets/products/t5.jpg'),
  t6: require('../../../../assets/products/t6.jpg'),
  t7: require('../../../../assets/products/t7.jpg'),
  b1: require('../../../../assets/products/b1.jpg'),
  b2: require('../../../../assets/products/b2.jpg'),
  b3: require('../../../../assets/products/b3.jpg'),
  b4: require('../../../../assets/products/b4.jpg'),
  b5: require('../../../../assets/products/b5.jpg'),
  s1: require('../../../../assets/products/s1.jpg'),
  s2: require('../../../../assets/products/s2.jpg'),
  s3: require('../../../../assets/products/s3.jpg'),
  s4: require('../../../../assets/products/s4.jpg'),
  p1: require('../../../../assets/products/p1.jpg'),
  p2: require('../../../../assets/products/p2.jpg'),
  p3: require('../../../../assets/products/p3.jpg'),
  p4: require('../../../../assets/products/p4.jpg'),
  p5: require('../../../../assets/products/p5.jpg'),
  p6: require('../../../../assets/products/p6.jpg'),
};
